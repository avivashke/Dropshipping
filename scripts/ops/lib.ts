/**
 * Shared plumbing for the ops commands: env files, local state, output.
 *
 * No dependencies and no Bun-only APIs — everything here is `node:fs`, so
 * `tsc --noEmit` stays clean and the scripts run the same way anywhere.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const ROOT = process.cwd();

export const paths = {
  envLocal: join(ROOT, ".env.local"),
  env: join(ROOT, ".env"),
  state: join(ROOT, "data/ops-state.json"),
  reports: join(ROOT, "data/reports"),
  log: join(ROOT, "data/ops.log"),
  pins: join(ROOT, "public/pins/pins.json"),
  mail: join(ROOT, "content/emails"),
};

export type PinRecord = { file: string; pinId: string; at: string; title: string };
export type OpsState = { pins: PinRecord[]; emails: Record<string, string> };

function parseEnvFile(file: string): Record<string, string> {
  if (!existsSync(file)) return {};
  const out: Record<string, string> = {};
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const match = /^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
    if (!match) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length > 1) ||
      (value.startsWith("'") && value.endsWith("'") && value.length > 1)
    ) {
      value = value.slice(1, -1);
    }
    out[match[1]] = value;
  }
  return out;
}

/** `.env.local` wins over `.env`; real environment variables win over both. */
export function loadEnv(): void {
  for (const file of [paths.envLocal, paths.env]) {
    for (const [key, value] of Object.entries(parseEnvFile(file))) {
      if (!process.env[key]) process.env[key] = value;
    }
  }
}

/** Updates keys in `.env.local` in place, appending the ones that are missing. */
export function setEnvValues(patch: Record<string, string>): void {
  mkdirSync(dirname(paths.envLocal), { recursive: true });
  const lines = existsSync(paths.envLocal) ? readFileSync(paths.envLocal, "utf8").split("\n") : [];
  const pending = new Map(Object.entries(patch));

  const next = lines.map((line) => {
    const match = /^\s*([A-Z0-9_]+)\s*=/.exec(line);
    if (!match) return line;
    const value = pending.get(match[1]);
    if (value === undefined) return line;
    pending.delete(match[1]);
    return `${match[1]}=${value}`;
  });

  if (pending.size) {
    if (next.length && next[next.length - 1].trim() !== "") next.push("");
    for (const [key, value] of pending) next.push(`${key}=${value}`);
  }

  writeFileSync(paths.envLocal, next.join("\n").replace(/\n*$/, "\n"), "utf8");
}

export function readState(): OpsState {
  if (!existsSync(paths.state)) return { pins: [], emails: {} };
  try {
    const parsed = JSON.parse(readFileSync(paths.state, "utf8")) as Partial<OpsState>;
    return { pins: parsed.pins || [], emails: parsed.emails || {} };
  } catch {
    return { pins: [], emails: {} };
  }
}

export function writeState(state: OpsState): void {
  mkdirSync(dirname(paths.state), { recursive: true });
  writeFileSync(paths.state, `${JSON.stringify(state, null, 2)}\n`, "utf8");
}

export async function httpJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`${init?.method || "GET"} ${url} → ${response.status}: ${text.slice(0, 300)}`);
  }
  return (text ? JSON.parse(text) : {}) as T;
}

export function heading(title: string): void {
  console.log(`\n\x1b[1m${title}\x1b[0m`);
}

export function row(label: string, value: string, width = 20): void {
  console.log(`  ${(label + " ".repeat(width)).slice(0, width)} ${value}`);
}

export function say(message = ""): void {
  console.log(message);
}

export function done(message: string): void {
  console.log(`\x1b[32m✓\x1b[0m ${message}`);
}

export function warn(message: string): void {
  console.log(`\x1b[33m!\x1b[0m ${message}`);
}

export function bad(message: string): void {
  console.log(`\x1b[31m✗\x1b[0m ${message}`);
}

export function flag(ok: boolean, yes = "ok", no = "missing"): string {
  return ok ? `\x1b[32m${yes}\x1b[0m` : `\x1b[31m${no}\x1b[0m`;
}
