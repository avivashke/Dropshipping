/**
 * Quietfold ops — the whole store from one command.
 *
 *   bun run ops status            what is live, what is missing, what is next
 *   bun run ops doctor            call every API and print the real errors
 *   bun run ops payments polar    map the catalogue to Polar products ids
 *   bun run ops payments stripe   create the Stripe delivery webhook
 *   bun run ops secrets           push .env.local secrets to the Worker
 *   bun run ops pin next|post     post the next scheduled pins
 *   bun run ops mail drip         send the due emails of The Sunday Reset
 *   bun run ops report            last 7/30 days of sales, list and pins
 *   bun run ops daily             exactly what the 09:07 job runs
 *   bun run ops schedule install  run `daily` on this Mac every morning
 *   bun run ops deploy            build, deploy, then say what is still off
 *
 * Add `--dry` to pin/mail/daily to see what would happen without posting or
 * sending anything.
 */
import { execFileSync } from "node:child_process";
import { AgentMailClient } from "agentmail";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

import { PRODUCTS } from "../src/lib/catalog";
import { checkoutMode } from "../src/lib/integrations";
import { BUSINESS } from "../src/lib/site";
import * as mail from "./ops/mail";
import * as pinterest from "./ops/pinterest";
import * as resend from "./ops/resend";
import * as stripe from "./ops/stripe";
import {
  ROOT,
  bad,
  done,
  heading,
  httpJson,
  loadEnv,
  paths,
  readState,
  row,
  say,
  setEnvValues,
  warn,
  writeState,
} from "./ops/lib";

const argv = process.argv.slice(2);
const command = argv[0] || "status";
const sub = argv[1] && !argv[1].startsWith("--") ? argv[1] : "";
const dry = argv.includes("--dry");
const WORKER = "quietfold";
const LABEL = "co.quietfold.ops";

type Pin = {
  file: string;
  product: string;
  title: string;
  description: string;
  board: string;
  link: string;
};

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://quietfold.avivashke95.workers.dev").replace(/\/+$/, "");
}

function polarBase(): string {
  return (process.env.POLAR_ENVIRONMENT || "").trim().toLowerCase() === "sandbox"
    ? "https://sandbox-api.polar.sh"
    : "https://api.polar.sh";
}

function readPins(): Pin[] {
  if (!existsSync(paths.pins)) return [];
  return JSON.parse(readFileSync(paths.pins, "utf8")) as Pin[];
}

/** Unposted pins, interleaved by product so the account never looks like a dump. */
function pinQueue(): Pin[] {
  const posted = new Set(readState().pins.map((record) => record.file));
  const open = readPins().filter((pin) => !posted.has(pin.file));

  const byProduct = new Map<string, Pin[]>();
  for (const pin of open) {
    const list = byProduct.get(pin.product) || [];
    list.push(pin);
    byProduct.set(pin.product, list);
  }

  const groups = [...byProduct.values()];
  const ordered: Pin[] = [];
  for (let round = 0; ordered.length < open.length && round < 100; round++) {
    for (const group of groups) {
      const pin = group[round];
      if (pin) ordered.push(pin);
    }
  }
  return ordered;
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

// ── status ──────────────────────────────────────────────────────────────

function cmdStatus(): void {
  const mode = checkoutMode();
  const state = readState();
  const pins = readPins();
  const postedToday = state.pins.filter((record) => record.at.slice(0, 10) === today()).length;
  const emails = mail.list();

  heading(`Quietfold — ${today()}`);
  row("storefront", siteUrl());
  row("checkout", mode === "demo" ? "DEMO — every order is free" : `live via ${mode}`);
  row("order email", process.env.RESEND_API_KEY ? `resend · ${resend.sender()}` : "off — links on screen only");
  row("list", process.env.RESEND_AUDIENCE_ID ? "The Sunday Reset" : "no audience yet");
  row("pinterest", process.env.PINTEREST_ACCESS_TOKEN ? "token set" : "no token");
  row(
    "download links",
    process.env.DOWNLOAD_SECRET && process.env.DOWNLOAD_SECRET.length >= 24 ? "signed" : "development secret",
  );
  row("business address", BUSINESS.address ? "set" : "EMPTY — needed on /terms");
  row("pins", `${pins.length} built · ${state.pins.length} posted · ${postedToday} today`);
  row("emails", `${emails.length} written`);

  const blockers: string[] = [];
  if (mode === "demo") blockers.push("no payment key: every visitor downloads for free");
  if (!process.env.RESEND_API_KEY) blockers.push("no RESEND_API_KEY: no delivery email and no list");
  if (!process.env.PINTEREST_ACCESS_TOKEN) blockers.push("no PINTEREST token: pins go up by hand from docs/PINS.md");
  if (!BUSINESS.address) blockers.push("BUSINESS.address is empty in src/lib/site.ts");

  heading("Blocking launch");
  if (!blockers.length) done("nothing blocking");
  for (const blocker of blockers) warn(blocker);

  heading("Next pins");
  const next = pinQueue().slice(0, 2);
  if (!next.length) say("  every pin is posted — build more with: bun run pins");
  for (const pin of next) say(`  · ${pin.title}\n    ${pin.board}`);

  heading("Commands");
  say("  bun run ops doctor              call every API, see the real errors");
  say("  bun run ops daily               post 2 pins, send due emails, write report");
  say("  bun run ops mail test you@x.com see the drip in your own inbox");
}

// ── doctor ──────────────────────────────────────────────────────────────

async function cmdDoctor(): Promise<void> {
  heading("Live checks");

  if (process.env.STRIPE_SECRET_KEY) {
    try {
      const endpoints = await stripe.endpoints();
      done(`Stripe key works · ${endpoints.length} webhook endpoint(s)`);
      const hook = endpoints.find((endpoint) => endpoint.url === `${siteUrl()}/api/stripe/webhook`);
      if (hook) done(`delivery webhook registered (${hook.status || "enabled"})`);
      else warn("no /api/stripe/webhook endpoint — bun run ops payments stripe");
    } catch (error) {
      bad(`Stripe: ${(error as Error).message}`);
    }
  } else {
    warn("Stripe: no key");
  }

  if (process.env.POLAR_ACCESS_TOKEN) {
    try {
      const data = await httpJson<{ items?: { id: string; name: string }[] }>(
        `${polarBase()}/v1/products?limit=100`,
        { headers: { Authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}`, Accept: "application/json" } },
      );
      done(`Polar token works · ${(data.items || []).length} product(s)`);
      const mapped = PRODUCTS.filter((product) =>
        Boolean(process.env[`POLAR_PRODUCT_${product.slug.toUpperCase().replace(/-/g, "_")}`]),
      ).length;
      if (mapped === PRODUCTS.length) done("every product is mapped to a Polar id");
      else warn(`${mapped}/${PRODUCTS.length} products mapped — bun run ops payments polar`);
      if (!process.env.POLAR_WEBHOOK_SECRET) warn(`Polar: add POLAR_WEBHOOK_SECRET (endpoint ${siteUrl()}/api/polar/webhook)`);
    } catch (error) {
      bad(`Polar: ${(error as Error).message}`);
    }
  } else {
    warn("Polar: no token");
  }

  if (resend.hasResend()) {
    try {
      const list = await resend.domains();
      const verified = list.filter((domain) => domain.status === "verified");
      if (verified.length) done(`Resend domain verified: ${verified.map((domain) => domain.name).join(", ")}`);
      else warn(`Resend: no verified domain (${list.map((domain) => `${domain.name}:${domain.status}`).join(", ") || "none"})`);
      const audience = await resend.findAudience();
      if (audience) {
        const people = await resend.contacts(audience.id);
        done(`list "${audience.name}" · ${people.length} contact(s)`);
      } else {
        warn("Resend: no audience — bun run ops mail audience");
      }
    } catch (error) {
      bad(`Resend: ${(error as Error).message}`);
    }
  } else {
    warn("Resend: no key");
  }

  if (pinterest.hasPinterest()) {
    try {
      const me = await pinterest.whoami();
      done(`Pinterest connected as @${me.username}`);
    } catch (error) {
      bad(`Pinterest: ${(error as Error).message}`);
    }
  } else {
    warn("Pinterest: no access token");
  }

  if (process.env.AGENTMAIL_API_KEY) {
    try {
      const client = new AgentMailClient({ apiKey: process.env.AGENTMAIL_API_KEY });
      const { inboxes } = await client.inboxes.list({ limit: 100 });
      const wanted = (process.env.AGENTMAIL_INBOX || "").trim().toLowerCase();
      const inbox = (wanted ? inboxes.find((entry) => entry.email.toLowerCase() === wanted) : inboxes[0]) ?? null;
      if (inbox) done(`AgentMail · ${inbox.email} (${inboxes.length} inbox(es) in the account)`);
      else bad(`AgentMail: no inbox ${wanted} in this account`);

      const { webhooks } = await client.webhooks.list({ limit: 100 });
      const hook = webhooks.find((entry) => entry.url === `${siteUrl()}/api/agentmail/webhook`);
      if (!hook) warn("AgentMail: no reply webhook — open /api/agentmail/inbox once to create it");
      else if (!hook.enabled) warn(`AgentMail: webhook ${hook.webhookId} is disabled`);
      else done(`AgentMail reply webhook live · ${hook.url}`);
      if (hook && !process.env.AGENTMAIL_WEBHOOK_SECRET) {
        warn("AgentMail: add AGENTMAIL_WEBHOOK_SECRET — /api/agentmail/inbox prints it");
      }
    } catch (error) {
      bad(`AgentMail: ${(error as Error).message}`);
    }
  } else {
    warn("AgentMail: no key");
  }

  try {
    const response = await fetch(siteUrl(), { method: "GET" });
    if (response.ok) done(`site responds ${response.status}`);
    else bad(`site → ${response.status}`);
  } catch (error) {
    bad(`site unreachable: ${(error as Error).message}`);
  }
}

// ── payments ────────────────────────────────────────────────────────────

async function polarMap(): Promise<void> {
  if (!process.env.POLAR_ACCESS_TOKEN) {
    warn("Add POLAR_ACCESS_TOKEN to .env.local (Polar → Settings → Organization access token).");
    return;
  }
  const data = await httpJson<{ items?: { id: string; name: string }[] }>(`${polarBase()}/v1/products?limit=100`, {
    headers: { Authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}`, Accept: "application/json" },
  });
  const items = data.items || [];
  const patch: Record<string, string> = {};
  const missing: string[] = [];

  for (const product of PRODUCTS) {
    const wanted = normalize(product.name);
    const match =
      items.find((item) => normalize(item.name) === wanted) ||
      items.find((item) => normalize(item.name).includes(wanted) || wanted.includes(normalize(item.name)));
    const key = `POLAR_PRODUCT_${product.slug.toUpperCase().replace(/-/g, "_")}`;
    if (match) patch[key] = match.id;
    else missing.push(product.name);
  }

  heading("Polar products");
  for (const product of PRODUCTS) {
    const key = `POLAR_PRODUCT_${product.slug.toUpperCase().replace(/-/g, "_")}`;
    row(product.slug, patch[key] ? `mapped · ${patch[key]}` : "not found in Polar");
  }

  if (Object.keys(patch).length) {
    setEnvValues(patch);
    done("product ids written to .env.local");
    say("  now: bun run ops secrets push");
  }

  if (missing.length) {
    heading("Create these in Polar");
    for (const name of missing) say(`  · ${name}`);
    say("  Prices: $14 / $9 / $12 / $16 / $15 and $39 for the collection.");
    say("  Run this command again afterwards to map them.");
  }

  heading("Webhook");
  say(`  URL:    ${siteUrl()}/api/polar/webhook`);
  say("  Events: order.paid");
  say("  Copy the signing secret into POLAR_WEBHOOK_SECRET, then: bun run ops secrets push");
}

async function cmdPayments(): Promise<void> {
  if (!sub) {
    heading("Payments");
    row("current mode", checkoutMode());
    say("");
    say("  stripe  you are the seller. Lowest fees; VAT / sales tax is your job.");
    say("  polar   merchant of record. They collect and remit VAT and sales tax in");
    say("          every country. Best fit for selling worldwide with no entity.");
    say("");
    warn("Lemon Squeezy is shutting down: new stores closed 16 Nov 2026, processing");
    say("          ends 31 Mar 2027. Do not start there.");
    say("");
    say("  bun run ops payments polar    map the catalogue to Polar product ids");
    say("  bun run ops payments stripe   create the Stripe delivery webhook");
    return;
  }

  if (sub === "stripe") {
    if (!process.env.STRIPE_SECRET_KEY) {
      warn("Add STRIPE_SECRET_KEY to .env.local first (Stripe → Developers → API keys).");
      return;
    }
    const url = `${siteUrl()}/api/stripe/webhook`;
    const result = await stripe.ensureWebhook(url);
    if (result.created && result.secret) {
      setEnvValues({ STRIPE_WEBHOOK_SECRET: result.secret });
      done(`webhook created for ${url}`);
      done("signing secret written to .env.local");
      say("  now: bun run ops secrets push");
    } else if (result.created) {
      warn(`webhook created (${result.id}) but no secret came back — copy it from the dashboard`);
    } else {
      done(`webhook already exists for ${url}`);
      if (!process.env.STRIPE_WEBHOOK_SECRET) {
        warn("STRIPE_WEBHOOK_SECRET is empty — copy the signing secret from that endpoint");
      }
    }
    return;
  }

  if (sub === "polar") {
    await polarMap();
    return;
  }

  bad(`unknown provider: ${sub}`);
}

// ── secrets ─────────────────────────────────────────────────────────────

function cmdSecrets(): void {
  const names = [
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    "POLAR_ACCESS_TOKEN",
    "POLAR_WEBHOOK_SECRET",
    "RESEND_API_KEY",
    "RESEND_AUDIENCE_ID",
    "DOWNLOAD_SECRET",
    "ADMIN_TOKEN",
    "AGENTMAIL_API_KEY",
    "AGENTMAIL_WEBHOOK_SECRET",
  ];
  const bin = join(ROOT, "node_modules/.bin/wrangler");
  if (!existsSync(bin)) {
    bad("wrangler is not installed — run: bun install");
    return;
  }

  heading(`Secrets → ${WORKER}`);
  for (const name of names) {
    const value = process.env[name];
    if (!value) {
      row(name, "skipped (empty)");
      continue;
    }
    try {
      execFileSync(bin, ["secret", "put", name, "--name", WORKER], {
        cwd: ROOT,
        input: value,
        stdio: ["pipe", "pipe", "pipe"],
      });
      done(name);
    } catch (error) {
      bad(`${name}: ${(error as Error).message.slice(0, 200)}`);
    }
  }
  say("");
  say("  Public values (NEXT_PUBLIC_SITE_URL, CHECKOUT_PROVIDER) live in wrangler.jsonc vars.");
}

// ── pins ────────────────────────────────────────────────────────────────

async function postPin(pin: Pin): Promise<void> {
  const boardId = await pinterest.ensureBoard(pin.board);
  const created = await pinterest.createPin({
    boardId,
    title: pin.title,
    description: pin.description,
    link: pin.link,
    imagePath: join(ROOT, "public", pin.file),
  });
  const state = readState();
  state.pins.push({ file: pin.file, pinId: created.id, at: new Date().toISOString(), title: pin.title });
  writeState(state);
  done(`${pin.title} → ${pin.board}`);
}

async function cmdPin(): Promise<void> {
  const action = sub || "next";

  if (action === "auth") {
    await pinterest.refreshToken();
    const me = await pinterest.whoami();
    done(`Pinterest connected as @${me.username}`);
    return;
  }

  if (action === "boards") {
    const boards = [...new Set(readPins().map((pin) => pin.board))];
    for (const board of boards) {
      if (dry) {
        say(`  would ensure board: ${board}`);
        continue;
      }
      const id = await pinterest.ensureBoard(board);
      done(`${board} → ${id}`);
    }
    return;
  }

  if (action === "next" || action === "post") {
    const countFlag = argv.find((arg) => arg.startsWith("--count="));
    const count = action === "next" ? 3 : Math.max(1, Number(countFlag?.split("=")[1] || 2));
    const queue = pinQueue().slice(0, count);
    if (!queue.length) {
      say("Every pin is already posted — build more with: bun run pins");
      return;
    }

    heading(action === "next" ? "Next pins" : dry ? "Would post" : "Posting");
    for (const pin of queue) {
      if (action === "next" || dry) {
        say(`  · ${pin.title}`);
        say(`    board: ${pin.board}`);
        say(`    link:  ${pin.link}`);
        continue;
      }
      if (!pinterest.hasPinterest()) {
        bad("PINTEREST_ACCESS_TOKEN is not set — bun run ops pin auth");
        return;
      }
      await postPin(pin);
    }
    return;
  }

  bad(`unknown: pin ${action}`);
}

// ── mail ────────────────────────────────────────────────────────────────

async function runDrip(): Promise<{ sent: number; contacts: number; skipped?: string }> {
  const emails = mail.list();
  if (!emails.length) return { sent: 0, contacts: 0, skipped: "content/emails is empty" };
  if (!resend.hasResend()) return { sent: 0, contacts: 0, skipped: "no RESEND_API_KEY" };

  const audience = await resend.ensureAudience();
  const people = await resend.contacts(audience);
  const state = readState();
  let sent = 0;

  for (const contact of people) {
    const joined = new Date(contact.created_at).getTime();
    if (!Number.isFinite(joined)) continue;
    const days = Math.floor((Date.now() - joined) / 86_400_000);

    for (const email of emails) {
      if (email.day > days) continue;
      const key = `${contact.email}:${email.file}`;
      if (state.emails[key]) continue;

      if (dry) {
        say(`  would send "${email.subject}" → ${contact.email}`);
        continue;
      }
      try {
        await resend.send({ to: contact.email, subject: email.subject, html: mail.render(email, siteUrl()) });
        state.emails[key] = new Date().toISOString();
        writeState(state);
        sent += 1;
      } catch (error) {
        warn(`${contact.email}: ${(error as Error).message}`);
      }
    }
  }

  return { sent, contacts: people.length };
}

async function cmdMail(): Promise<void> {
  const action = sub || "list";
  const emails = mail.list();

  if (action === "list") {
    heading("The Sunday Reset — drip");
    if (!emails.length) warn("no files in content/emails");
    for (const email of emails) row(`day ${email.day}`, `${email.subject}  (${email.file})`, 8);
    if (resend.hasResend()) {
      try {
        const audience = await resend.findAudience();
        if (!audience) warn("no audience yet — bun run ops mail audience");
        else {
          const people = await resend.contacts(audience.id);
          row("audience", `${audience.name} · ${people.length} contact(s)`, 10);
          if (resend.mayBeTruncated(people)) warn("100+ contacts — only the first page is read");
        }
      } catch (error) {
        warn(`Resend: ${(error as Error).message}`);
      }
    } else {
      warn("RESEND_API_KEY is not set — nothing can be sent");
    }
    return;
  }

  if (action === "audience") {
    const id = await resend.ensureAudience();
    done(`audience ready: ${id}`);
    return;
  }

  if (action === "test") {
    const to = argv[2] && !argv[2].startsWith("--") ? argv[2] : "";
    if (!to) {
      bad("usage: bun run ops mail test you@example.com");
      return;
    }
    const first = emails[0];
    if (!first) {
      bad("no emails in content/emails");
      return;
    }
    if (!resend.hasResend()) {
      bad("RESEND_API_KEY is not set");
      return;
    }
    await resend.send({ to, subject: `[test] ${first.subject}`, html: mail.render(first, siteUrl()) });
    done(`test of "${first.subject}" sent to ${to}`);
    return;
  }

  if (action === "drip") {
    const result = await runDrip();
    if (result.skipped) warn(`skipped: ${result.skipped}`);
    else done(`${result.sent} email(s) sent to ${result.contacts} contact(s)`);
    return;
  }

  bad(`unknown: mail ${action}`);
}

// ── report ──────────────────────────────────────────────────────────────

async function cmdReport(): Promise<void> {
  heading(`Report — ${today()}`);
  const lines: string[] = [`# Quietfold — ${today()}`, ""];

  if (process.env.STRIPE_SECRET_KEY) {
    try {
      const week = await stripe.sales(7);
      const month = await stripe.sales(30);
      row("Stripe 7d", `${week.orders} order(s) · $${(week.gross / 100).toFixed(2)}`);
      row("Stripe 30d", `${month.orders} order(s) · $${(month.gross / 100).toFixed(2)}`);
      lines.push(
        `- Stripe, last 7 days: **${week.orders}** orders, **$${(week.gross / 100).toFixed(2)}**`,
        `- Stripe, last 30 days: **${month.orders}** orders, **$${(month.gross / 100).toFixed(2)}**`,
      );
    } catch (error) {
      warn(`Stripe: ${(error as Error).message}`);
    }
  } else {
    lines.push("- Stripe: no key (checkout is not live)");
  }

  const state = readState();
  lines.push(
    `- Pins posted: **${state.pins.length}** of ${readPins().length}`,
    `- Pins posted today: **${state.pins.filter((record) => record.at.slice(0, 10) === today()).length}**`,
  );

  if (resend.hasResend()) {
    try {
      const audience = await resend.findAudience();
      if (audience) {
        const people = await resend.contacts(audience.id);
        row("list", `${people.length} contact(s)`);
        lines.push(`- The Sunday Reset: **${people.length}** contact(s)`);
      }
    } catch (error) {
      warn(`Resend: ${(error as Error).message}`);
    }
  }

  mkdirSync(paths.reports, { recursive: true });
  const file = join(paths.reports, `${today()}.md`);
  writeFileSync(file, `${lines.join("\n")}\n`, "utf8");
  done(`written to ${file.replace(ROOT + "/", "")}`);
}

// ── daily ───────────────────────────────────────────────────────────────

async function cmdDaily(): Promise<void> {
  heading(`Quietfold daily — ${today()}`);

  try {
    if (!pinterest.hasPinterest()) {
      warn("pins: no Pinterest token — skipped");
    } else {
      const queue = pinQueue().slice(0, 2);
      if (!queue.length) say("  pins: queue empty");
      for (const pin of queue) {
        if (dry) {
          say(`  would post: ${pin.title}`);
          continue;
        }
        await postPin(pin);
      }
    }
  } catch (error) {
    bad(`pins: ${(error as Error).message}`);
  }

  try {
    const result = await runDrip();
    if (result.skipped) warn(`mail: ${result.skipped}`);
    else done(`mail: ${result.sent} sent · ${result.contacts} contact(s)`);
  } catch (error) {
    bad(`mail: ${(error as Error).message}`);
  }

  try {
    await cmdReport();
  } catch (error) {
    bad(`report: ${(error as Error).message}`);
  }
}

// ── schedule (launchd, macOS) ───────────────────────────────────────────

function plistPath(): string {
  return join(homedir(), "Library/LaunchAgents", `${LABEL}.plist`);
}

function plist(): string {
  const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${escape(process.execPath)}</string>
    <string>${escape(join(ROOT, "scripts/ops.ts"))}</string>
    <string>daily</string>
  </array>
  <key>WorkingDirectory</key><string>${escape(ROOT)}</string>
  <key>StartCalendarInterval</key>
  <dict><key>Hour</key><integer>9</integer><key>Minute</key><integer>7</integer></dict>
  <key>StandardOutPath</key><string>${escape(paths.log)}</string>
  <key>StandardErrorPath</key><string>${escape(paths.log)}</string>
  <key>RunAtLoad</key><false/>
</dict>
</plist>
`;
}

function cmdSchedule(): void {
  const action = sub || "status";
  const file = plistPath();

  if (action === "install") {
    mkdirSync(dirname(file), { recursive: true });
    mkdirSync(dirname(paths.log), { recursive: true });
    writeFileSync(file, plist(), "utf8");
    try {
      execFileSync("launchctl", ["unload", file], { stdio: "ignore" });
    } catch {
      // not loaded yet
    }
    execFileSync("launchctl", ["load", "-w", file], { stdio: "inherit" });
    done(`installed: 09:07 every day → ${paths.log.replace(ROOT + "/", "")}`);
    say("  remove with: bun run ops schedule remove");
    return;
  }

  if (action === "remove") {
    try {
      execFileSync("launchctl", ["unload", "-w", file], { stdio: "ignore" });
    } catch {
      // was not loaded
    }
    if (existsSync(file)) rmSync(file);
    done("daily job removed");
    return;
  }

  try {
    const out = execFileSync("launchctl", ["list"], { encoding: "utf8" });
    const line = out.split("\n").find((entry) => entry.includes(LABEL));
    if (line) done(`loaded: ${line.trim()}`);
    else warn("not installed — bun run ops schedule install");
  } catch {
    warn("launchctl is not available on this machine");
  }
}

// ── deploy ──────────────────────────────────────────────────────────────

function cmdDeploy(): void {
  if (checkoutMode() === "demo") warn("checkout is in demo mode — deploying now means free downloads");
  execFileSync(process.execPath, ["run", "cf:build"], { cwd: ROOT, stdio: "inherit" });
  execFileSync(process.execPath, ["run", "cf:deploy"], { cwd: ROOT, stdio: "inherit" });
  say("");
  done(`deployed — ${siteUrl()}`);
  say("  next: bun run ops doctor");
}

// ── entry ───────────────────────────────────────────────────────────────

function help(): void {
  say("Quietfold ops");
  say("");
  say("  bun run ops status");
  say("  bun run ops doctor");
  say("  bun run ops payments [polar|stripe]");
  say("  bun run ops secrets");
  say("  bun run ops pin [next|post|boards|auth] [--dry] [--count=2]");
  say("  bun run ops mail [list|drip|audience|test <email>] [--dry]");
  say("  bun run ops report");
  say("  bun run ops daily [--dry]");
  say("  bun run ops schedule [install|remove|status]");
  say("  bun run ops deploy");
}

async function main(): Promise<void> {
  loadEnv();
  switch (command) {
    case "status":
      cmdStatus();
      break;
    case "doctor":
      await cmdDoctor();
      break;
    case "payments":
      await cmdPayments();
      break;
    case "secrets":
      cmdSecrets();
      break;
    case "pin":
      await cmdPin();
      break;
    case "mail":
      await cmdMail();
      break;
    case "report":
      await cmdReport();
      break;
    case "daily":
      await cmdDaily();
      break;
    case "schedule":
      cmdSchedule();
      break;
    case "deploy":
      cmdDeploy();
      break;
    default:
      help();
  }
}

main().catch((error: unknown) => {
  bad((error as Error).message || String(error));
  process.exitCode = 1;
});
