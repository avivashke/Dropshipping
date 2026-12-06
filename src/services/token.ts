import type { Env } from '../types';

const enc = new TextEncoder();
const DEMO_FALLBACK_SECRET = 'quietfold-demo-download-signing-key-2025-change-in-prod';

function getSecret(env: Env): string {
  if (env.DOWNLOAD_SECRET && env.DOWNLOAD_SECRET.length >= 16) {
    return env.DOWNLOAD_SECRET;
  }
  if (env.ADMIN_SECRET && env.ADMIN_SECRET.length >= 16) {
    return env.ADMIN_SECRET;
  }
  return DEMO_FALLBACK_SECRET;
}

function b64url(bytes: Uint8Array): string {
  let raw = '';
  for (const byte of bytes) raw += String.fromCharCode(byte);
  return btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function unb64url(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function importSigningKey(env: Env): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    enc.encode(getSecret(env)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export interface DownloadPayload {
  /** product slugs */
  s: string[];
  /** expiry unix seconds */
  e: number;
  /** order id */
  o: string;
}

export const DOWNLOAD_TTL_DAYS = 30;

export async function signDownloadToken(payload: DownloadPayload, env: Env): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign('HMAC', await importSigningKey(env), enc.encode(body));
  return `${body}.${b64url(new Uint8Array(sig))}`;
}

export async function verifyDownloadToken(
  token: string | null | undefined,
  env: Env
): Promise<DownloadPayload | null> {
  if (!token || !token.includes('.')) return null;
  const [body, signature] = token.split('.');
  if (!body || !signature) return null;
  try {
    const valid = await crypto.subtle.verify(
      'HMAC',
      await importSigningKey(env),
      unb64url(signature),
      enc.encode(body)
    );
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(unb64url(body))) as DownloadPayload;
    if (!Array.isArray(payload.s) || payload.s.length === 0 || !payload.e) return null;
    if (payload.e * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function buildDownloadLinks(origin: string, token: string) {
  const base = origin.replace(/\/+$/, '');
  const encoded = encodeURIComponent(token);
  return {
    a4: `${base}/api/download?t=${encoded}&size=a4`,
    letter: `${base}/api/download?t=${encoded}&size=letter`,
  };
}
