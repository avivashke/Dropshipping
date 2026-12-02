import { AgentMailClient } from "agentmail";
import { hasAgentMail, siteUrl } from "./integrations";
import { SITE } from "./site";

const INBOX_NAME = "Quietfold support";
const INBOX_USERNAME = "quietfold";
const REPLIED_LABEL = "quietfold-replied";
const WEBHOOK_CLIENT_ID = "quietfold-support-webhook";

/** The address in AGENTMAIL_INBOX, lowercased. Empty = create one on first use. */
function configuredInbox(): string {
  return (process.env.AGENTMAIL_INBOX || "").trim().toLowerCase();
}

/** Server-only AgentMail client. Null when AGENTMAIL_API_KEY is not set. */
export function agentMailClient(): AgentMailClient | null {
  const apiKey = process.env.AGENTMAIL_API_KEY;
  return apiKey ? new AgentMailClient({ apiKey }) : null;
}

export type SupportInbox = { inboxId: string; email: string };

/**
 * The inbox the store answers from. Created on first use, so setup stays a
 * single request and the owner never has to paste an inbox id anywhere.
 */
export async function ensureSupportInbox(): Promise<SupportInbox | null> {
  if (!hasAgentMail()) return null;
  const client = agentMailClient();
  if (!client) return null;

  const wanted = configuredInbox();
  const { inboxes } = await client.inboxes.list({ limit: 100 });
  const existing = wanted
    ? inboxes.find((inbox) => inbox.email.toLowerCase() === wanted)
    : inboxes.find((inbox) => inbox.displayName === INBOX_NAME) ??
      inboxes.find((inbox) => inbox.email.startsWith(`${INBOX_USERNAME}@`));
  if (existing) return { inboxId: existing.inboxId, email: existing.email };

  if (wanted) {
    throw new Error(
      `AGENTMAIL_INBOX is ${wanted}, but this AgentMail account has no such inbox — fix the address or create the inbox in the console.`,
    );
  }

  const created = await client.inboxes.create({
    username: INBOX_USERNAME,
    displayName: INBOX_NAME,
    clientId: "quietfold-support-inbox",
  });
  return { inboxId: created.inboxId, email: created.email };
}

export type SupportWebhook = {
  webhookId: string;
  url: string;
  secret: string;
  enabled: boolean;
  created: boolean;
};

/**
 * Registers the reply webhook once and returns its signing secret, so turning
 * on automatic answers is one request instead of a console copy-paste. The
 * address points at NEXT_PUBLIC_SITE_URL, never at the request's own host.
 */
export async function ensureReplyWebhook(): Promise<SupportWebhook | null> {
  if (!hasAgentMail()) return null;
  const client = agentMailClient();
  if (!client) return null;

  const url = `${siteUrl()}/api/agentmail/webhook`;
  const { webhooks } = await client.webhooks.list({ limit: 100 });
  const existing = webhooks.find((hook) => hook.url === url);
  if (existing) {
    return {
      webhookId: existing.webhookId,
      url: existing.url,
      secret: existing.secret,
      enabled: existing.enabled,
      created: false,
    };
  }

  const created = await client.webhooks.create({
    url,
    eventTypes: ["message.received"],
    clientId: WEBHOOK_CLIENT_ID,
  });
  return {
    webhookId: created.webhookId,
    url: created.url,
    secret: created.secret,
    enabled: created.enabled,
    created: true,
  };
}

export type SupportReply = { text: string; html: string };

type Topic = { match: RegExp; answer: string };

/**
 * Answers the handful of questions a printable-planner store actually gets.
 * Rule-based on purpose: nothing in an incoming email can steer it.
 */
const TOPICS: Topic[] = [
  {
    match: /\b(refund|money back|return|cancel)/i,
    answer: `Of course — every Quietfold order is covered by our ${SITE.guaranteeDays}-day money-back guarantee. Reply with the email address you paid with (or the order number from your receipt) and the full amount goes back to your card, usually within one business day. There is nothing to return: the files are yours to keep.`,
  },
  {
    match: /\b(download|link|expired|file|pdf|access)/i,
    answer: `Your download links are in the receipt email and stay valid for 7 days. If yours has expired or a file will not open, reply with the address you ordered with and I will send a fresh link straight away. Every purchase includes both A4 and US Letter.`,
  },
  {
    match: /\b(print|paper|a4|letter|margin|scale)/i,
    answer: `Every product comes in A4 and US Letter. Print at 100% ("actual size"), not "fit to page", and the margins come out as designed. Plain 80–100 gsm paper is plenty — the pages are mostly black on white to keep ink use down.`,
  },
  {
    match: /\b(tax|vat|invoice|receipt|billing)/i,
    answer: `Tax for the country you are buying from is calculated at checkout and shown before you pay. Your receipt email is your invoice; if you need a business name or VAT number on it, reply with those details and I will send an updated one.`,
  },
  {
    match: /\b(goodnotes|notability|ipad|tablet|digital|stylus)/i,
    answer: `Yes — the PDFs import into Goodnotes, Notability and any other annotation app on iPad or Android. Open the file in the app and write on it with a stylus; the pages are undated, so the same sheet works every week.`,
  },
];

const FALLBACK =
  "Thank you for writing — a real person reads every message and replies within one business day. Adding your order number (it is on the receipt) helps me find it faster.";

export function supportAnswer(input: { subject?: string; text?: string }): SupportReply {
  const said = `${input.subject ?? ""}\n${input.text ?? ""}`;
  const body = TOPICS.find((topic) => topic.match.test(said))?.answer ?? FALLBACK;
  const paragraphs = body.split("\n\n");

  return {
    text: `${body}\n\n— ${SITE.name}, printable planners\n${siteUrl()}\nQuestions: ${SITE.supportEmail}`,
    html: `<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;font-size:14px;line-height:1.65;color:#2b2822">${paragraphs
      .map((paragraph) => `<p style="margin:0 0 14px">${paragraph}</p>`)
      .join("")}<p style="margin:22px 0 0;color:#8a8178;font-size:12px">${SITE.name} — printable planners<br><a href="${siteUrl()}">${siteUrl()}</a> · ${SITE.supportEmail}</p></div>`,
  };
}

export type IncomingEmail = {
  inboxId: string;
  messageId: string;
  from: string;
  subject?: string;
  text?: string;
  labels?: string[];
};

const AUTOMATED_SUBJECT =
  /^(auto[- ]?reply|automatic reply|out of office|undeliverable|mail delivery|delivery status)/i;
const AUTOMATED_SENDER = /^(no-?reply|do-?not-?reply|mailer-daemon|postmaster)@/i;

function addressOf(from: string): string {
  const bracketed = from.match(/<([^>]+)>/);
  return (bracketed ? bracketed[1] : from).trim().toLowerCase();
}

/** Skips our own mail, bounces, holiday autoresponders and messages already answered. */
export function shouldAnswer(email: IncomingEmail): boolean {
  const sender = addressOf(email.from);
  if (!sender.includes("@")) return false;
  if (sender === email.inboxId.toLowerCase()) return false;
  if (AUTOMATED_SENDER.test(sender)) return false;
  if (AUTOMATED_SUBJECT.test(email.subject ?? "")) return false;
  if (email.labels?.includes(REPLIED_LABEL)) return false;
  return true;
}

/** Replies through the inbox that received the mail, then marks it answered. */
export async function answerCustomer(email: IncomingEmail): Promise<boolean> {
  const client = agentMailClient();
  if (!client) return false;

  const reply = supportAnswer(email);
  await client.inboxes.messages.reply(email.inboxId, email.messageId, {
    text: reply.text,
    html: reply.html,
  });

  try {
    await client.inboxes.messages.update(email.inboxId, email.messageId, {
      addLabels: [REPLIED_LABEL],
    });
  } catch (error) {
    // The reply is already out; a missing label only risks a duplicate answer on a retry.
    console.error("agentmail_label_failed", error);
  }
  return true;
}
