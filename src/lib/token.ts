import { siteUrl } from "./integrations";

const enc = new TextEncoder();

const EPHEMERAL_DEV_SECRET = Array.from(crypto.getRandomValues(new Uint8Array(32)))
  .map((b) => b.toString(16).padStart(2, "0"))
  .join("");

function secret(): string {
  const configured = process.env.DOWNLOAD_SECRET;
  if (configured && configured.length >= 24) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error("DOWNLOAD_SECRET must be set (>= 24 chars) in production.");
  }
  return EPHEMERAL_DEV_SECRET;
}

export function downloadSecretIsSet(): boolean {
  return Boolean(process.env.DOWNLOAD_SECRET && process.env.DOWNLOAD_SECRET.length >= 24);
}

function b64url(bytes: Uint8Array): string {
  let raw = "";
  for (const byte of bytes) raw += String.fromCharCode(byte);
  return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function unb64url(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function key(): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

export type DownloadPayload = {
  /** product slugs */
  s: string[];
  /** expiry, unix seconds */
  e: number;
  /** order reference */
  o?: string;
};

export const DOWNLOAD_TTL_DAYS = 7;

export async function signDownload(payload: DownloadPayload): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign("HMAC", await key(), enc.encode(body));
  return `${body}.${b64url(new Uint8Array(signature))}`;
}

export async function readDownload(token: string | null | undefined): Promise<DownloadPayload | null> {
  if (!token || !token.includes(".")) return null;
  const [body, signature] = token.split(".");
  try {
    const valid = await crypto.subtle.verify(
      "HMAC",
      await key(),
      unb64url(signature),
      enc.encode(body),
    );
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(unb64url(body))) as DownloadPayload;
    if (!payload?.s?.length || !payload.e || payload.e * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function downloadUrlFor(
  slugs: string[],
  orderId: string,
  size = "a4",
  base?: string,
): Promise<string> {
  const token = await signDownload({
    s: slugs,
    o: orderId,
    e: Math.floor(Date.now() / 1000) + DOWNLOAD_TTL_DAYS * 86_400,
  });
  return `${(base || siteUrl()).replace(/\/+$/, "")}/api/download?t=${encodeURIComponent(token)}&size=${size}`;
}

/** Stripe sends `t=<timestamp>,v1=<signature>`; verified with Web Crypto so it runs on Workers. */
export async function verifyStripeSignature(payload: string, header: string | null, webhookSecret: string): Promise<boolean> {
  if (!header) return false;
  const parts = header.split(",").reduce<Record<string, string>>((acc, part) => {
    const [k, v] = part.split("=");
    if (k && v) acc[k] = v;
    return acc;
  }, {});
  const timestamp = Number(parts.t);
  const signature = parts.v1;
  if (!timestamp || !signature) return false;
  if (Math.abs(Date.now() / 1000 - timestamp) > 300) return false;

  const signed = await crypto.subtle.sign(
    "HMAC",
    await crypto.subtle.importKey("raw", enc.encode(webhookSecret), { name: "HMAC", hash: "SHA-256" }, false, [
      "sign",
    ]),
    enc.encode(`${timestamp}.${payload}`),
  );
  const expected = Array.from(new Uint8Array(signed))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}

/**
 * AgentMail (via Svix) signs with `svix-id`, `svix-timestamp` and
 * `svix-signature`: base64 HMAC-SHA256 over `<id>.<timestamp>.<raw body>`,
 * keyed with the base64 part of the `whsec_` secret. Web Crypto keeps this
 * working on Workers, next to the Stripe check above.
 */
export async function verifyAgentMailSignature(
  payload: string,
  headers: Headers,
  webhookSecret: string,
): Promise<boolean> {
  const id = headers.get("svix-id");
  const timestamp = headers.get("svix-timestamp");
  const header = headers.get("svix-signature");
  if (!id || !timestamp || !header) return false;

  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(Date.now() / 1000 - seconds) > 300) return false;

  let keyBytes: Uint8Array<ArrayBuffer>;
  try {
    keyBytes = unb64url(webhookSecret.replace(/^whsec_/, ""));
  } catch {
    return false;
  }

  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const expected = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, enc.encode(`${id}.${timestamp}.${payload}`)),
  );

  for (const candidate of header.split(" ")) {
    const [version, value] = candidate.split(",");
    if (version !== "v1" || !value) continue;

    let received: Uint8Array<ArrayBuffer>;
    try {
      received = unb64url(value);
    } catch {
      continue;
    }
    if (received.length !== expected.length) continue;

    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= expected[i] ^ received[i];
    if (diff === 0) return true;
  }

  return false;
}

/**
 * Polar signs with the Standard Webhooks headers: `webhook-id`,
 * `webhook-timestamp` and `webhook-signature` (`v1,<base64 HMAC>` over
 * `<id>.<timestamp>.<raw body>`). Secrets created after 8 Sep 2026 are
 * Standard Webhooks (`whsec_…`, key = base64 part); older ones key the raw
 * string. Both are tried so an existing endpoint keeps working.
 */
export async function verifyPolarSignature(
  payload: string,
  headers: Headers,
  webhookSecret: string,
): Promise<boolean> {
  const id = headers.get("webhook-id");
  const timestamp = headers.get("webhook-timestamp");
  const header = headers.get("webhook-signature");
  if (!id || !timestamp || !header) return false;

  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(Date.now() / 1000 - seconds) > 300) return false;

  const keys: BufferSource[] = [enc.encode(webhookSecret)];
  try {
    keys.unshift(unb64url(webhookSecret.replace(/^whsec_/, "")));
  } catch {
    // Not base64 — the raw key alone will have to do.
  }

  const signed = enc.encode(`${id}.${timestamp}.${payload}`);

  for (const keyBytes of keys) {
    const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, [
      "sign",
    ]);
    const expected = new Uint8Array(await crypto.subtle.sign("HMAC", key, signed));

    for (const candidate of header.split(" ")) {
      const [version, value] = candidate.split(",");
      if (version !== "v1" || !value) continue;

      let received: Uint8Array<ArrayBuffer>;
      try {
        received = unb64url(value);
      } catch {
        continue;
      }
      if (received.length !== expected.length) continue;

      let diff = 0;
      for (let i = 0; i < expected.length; i++) diff |= expected[i] ^ received[i];
      if (diff === 0) return true;
    }
  }

  return false;
}
