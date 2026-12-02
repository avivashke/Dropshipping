/**
 * Resend — the list and the emails.
 *
 * The audience is "The Sunday Reset". `ensureAudience` creates it once and
 * remembers the id in .env.local, so the store's newsletter form starts adding
 * people to a real list without another dashboard visit.
 */
import { httpJson, setEnvValues } from "./lib";

const API = "https://api.resend.com";

export function hasResend(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

function key(): string {
  const value = process.env.RESEND_API_KEY;
  if (!value) throw new Error("RESEND_API_KEY is not set (.env.local).");
  return value;
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  return httpJson<T>(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${key()}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
}

export function sender(): string {
  return process.env.RESEND_FROM || "Quietfold <hello@quietfold.co>";
}

export async function findAudience(): Promise<{ id: string; name: string } | null> {
  if (process.env.RESEND_AUDIENCE_ID) {
    return { id: process.env.RESEND_AUDIENCE_ID, name: "configured" };
  }
  const data = await call<{ data?: { id: string; name: string }[] }>("/audiences");
  const first = (data.data || [])[0];
  return first ? { id: first.id, name: first.name } : null;
}

export async function ensureAudience(): Promise<string> {
  const found = await findAudience();
  if (found) {
    if (!process.env.RESEND_AUDIENCE_ID) {
      setEnvValues({ RESEND_AUDIENCE_ID: found.id });
      process.env.RESEND_AUDIENCE_ID = found.id;
    }
    return found.id;
  }
  const created = await call<{ id: string }>("/audiences", {
    method: "POST",
    body: JSON.stringify({ name: "The Sunday Reset" }),
  });
  setEnvValues({ RESEND_AUDIENCE_ID: created.id });
  process.env.RESEND_AUDIENCE_ID = created.id;
  return created.id;
}

export type Contact = { id: string; email: string; created_at: string; unsubscribed?: boolean };

export async function contacts(audienceId: string): Promise<Contact[]> {
  const data = await call<{ data?: Contact[] }>(`/audiences/${audienceId}/contacts?limit=100`);
  return (data.data || []).filter((contact) => !contact.unsubscribed);
}

/** True when the audience has more than one page of contacts. */
export function mayBeTruncated(list: Contact[]): boolean {
  return list.length >= 100;
}

export async function send(input: { to: string; subject: string; html: string }): Promise<string> {
  const data = await call<{ id: string }>("/emails", {
    method: "POST",
    body: JSON.stringify({
      from: sender(),
      to: [input.to],
      subject: input.subject,
      html: input.html,
    }),
  });
  return data.id;
}

export async function domains(): Promise<{ name: string; status: string }[]> {
  const data = await call<{ data?: { name: string; status: string }[] }>("/domains");
  return data.data || [];
}
