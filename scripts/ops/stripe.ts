/**
 * Stripe — the direct-seller route.
 *
 * Used by `bun run ops payments stripe` to create the webhook endpoint
 * automatically (so the signing secret never has to be copied by hand) and by
 * `bun run ops report` to read real sales numbers.
 */
import { httpJson } from "./lib";

const API = "https://api.stripe.com/v1";

function key(): string {
  const value = process.env.STRIPE_SECRET_KEY;
  if (!value) throw new Error("STRIPE_SECRET_KEY is not set (.env.local).");
  return value;
}

async function call<T>(
  path: string,
  params?: Record<string, string>,
  method: "GET" | "POST" = "GET",
): Promise<T> {
  const url = new URL(`${API}${path}`);
  const init: RequestInit = { method, headers: { Authorization: `Bearer ${key()}` } };

  if (method === "GET" && params) {
    for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  }
  if (method === "POST") {
    init.headers = { ...(init.headers as Record<string, string>), "Content-Type": "application/x-www-form-urlencoded" };
    init.body = new URLSearchParams(params || {}).toString();
  }

  return httpJson<T>(url.toString(), init);
}

export type WebhookEndpoint = {
  id: string;
  url: string;
  status?: string;
  enabled_events?: string[];
  secret?: string;
};

export async function endpoints(): Promise<WebhookEndpoint[]> {
  const data = await call<{ data?: WebhookEndpoint[] }>("/webhook_endpoints", { limit: "100" });
  return data.data || [];
}

/**
 * Creates the delivery webhook if it does not exist yet. Stripe only returns
 * the signing secret on creation, so an existing endpoint reports that instead
 * of pretending to have the secret.
 */
export async function ensureWebhook(url: string): Promise<{ created: boolean; id: string; secret?: string }> {
  const existing = (await endpoints()).find((endpoint) => endpoint.url === url);
  if (existing) return { created: false, id: existing.id };

  const created = await call<WebhookEndpoint>(
    "/webhook_endpoints",
    {
      url,
      description: "Quietfold order delivery",
      "enabled_events[0]": "checkout.session.completed",
    },
    "POST",
  );
  return { created: true, id: created.id, secret: created.secret };
}

export type Sales = { orders: number; gross: number; from: string };

/** Paid checkout sessions in the last `days` days. */
export async function sales(days: number): Promise<Sales> {
  const since = Math.floor((Date.now() - days * 86_400_000) / 1000);
  const data = await call<{ data?: { amount_total?: number | null; payment_status?: string }[] }>(
    "/checkout/sessions",
    { limit: "100", "created[gte]": String(since) },
  );
  const paid = (data.data || []).filter((session) => session.payment_status === "paid");
  return {
    orders: paid.length,
    gross: paid.reduce((sum, session) => sum + (session.amount_total || 0), 0),
    from: new Date(since * 1000).toISOString().slice(0, 10),
  };
}

export async function balance(): Promise<{ available: number; pending: number }> {
  const data = await call<{
    available?: { amount: number }[];
    pending?: { amount: number }[];
  }>("/balance");
  return {
    available: (data.available || []).reduce((sum, entry) => sum + entry.amount, 0),
    pending: (data.pending || []).reduce((sum, entry) => sum + entry.amount, 0),
  };
}
