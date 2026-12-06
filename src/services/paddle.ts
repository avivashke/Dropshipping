import type { FulfillmentType, PricedCartItem, SupportedCurrency } from '../types';

export interface CreatePaddleTransactionParams {
  apiKey: string;
  env: 'sandbox' | 'production';
  orderId: string;
  items: PricedCartItem[];
  shippingCents: number;
  discountCents: number;
  amountCents: number;
  currency: SupportedCurrency;
  customerEmail: string;
  fulfillmentType: FulfillmentType;
  shippingCountry: string;
  catalogPriceMap?: Record<string, string | undefined>;
}

export interface PaddleTransactionResponse {
  transactionId: string;
  checkoutUrl: string | null;
}

export function getPaddleApiBase(env: 'sandbox' | 'production'): string {
  return env === 'sandbox' ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com';
}

export async function createPaddleTransaction(
  params: CreatePaddleTransactionParams
): Promise<PaddleTransactionResponse> {
  const baseUrl = getPaddleApiBase(params.env);

  const summaryName =
    params.items.length === 1
      ? `${params.items[0].name}${params.items[0].qty > 1 ? ` ×${params.items[0].qty}` : ''}`
      : `Quietfold Order (${params.items.reduce((s, i) => s + i.qty, 0)} planners)`;

  const editionLabel =
    params.fulfillmentType === 'print_and_digital'
      ? `Printed & Bound Global Edition (${params.shippingCountry}) + Instant A4/Letter PDFs`
      : 'Instant Download A4 + US Letter Printable PDFs';

  // Use catalog price_id when purchasing a single un-discounted digital item with a mapped price ID
  const singleItem = params.items.length === 1 ? params.items[0] : null;
  const mappedPriceId =
    singleItem &&
    params.fulfillmentType === 'digital' &&
    params.discountCents === 0 &&
    params.shippingCents === 0 &&
    params.catalogPriceMap?.[singleItem.slug];

  const paddleItems = mappedPriceId
    ? [{ price_id: mappedPriceId, quantity: singleItem.qty }]
    : [
        {
          quantity: 1,
          price: {
            description: editionLabel,
            name: summaryName,
            unit_price: {
              amount: String(params.amountCents),
              currency_code: params.currency,
            },
            product: {
              name: `Quietfold — ${summaryName}`,
              description: editionLabel,
              tax_category: 'standard',
            },
          },
        },
      ];

  const payload = {
    items: paddleItems,
    currency_code: params.currency,
    collection_mode: 'automatic',
    custom_data: {
      order_id: params.orderId,
      customer_email: params.customerEmail,
      fulfillment_type: params.fulfillmentType,
      shipping_country: params.shippingCountry,
      slugs: params.items.map((i) => i.slug).join(','),
    },
  };

  const res = await fetch(`${baseUrl}/transactions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const json = (await res.json()) as {
    data?: { id?: string; checkout?: { url?: string | null } };
    error?: { detail?: string; code?: string };
  };

  if (!res.ok || !json.data?.id) {
    throw new Error(json.error?.detail || json.error?.code || `Paddle API error (${res.status})`);
  }

  return {
    transactionId: json.data.id,
    checkoutUrl: json.data.checkout?.url || null,
  };
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Verifies Paddle Billing `Paddle-Signature` header:
 * Format: `ts=<unix_seconds>;h1=<hex_hmac_sha256>`
 * Signed payload: `${ts}:${rawBody}`
 */
export async function verifyPaddleWebhookSignature(
  rawBody: string,
  signatureHeader: string,
  webhookSecret: string
): Promise<boolean> {
  if (!signatureHeader || !webhookSecret) return false;

  const parts = signatureHeader.split(';');
  let ts = '';
  const hashes: string[] = [];

  for (const part of parts) {
    const [k, v] = part.trim().split('=');
    if (k === 'ts' && v) ts = v;
    if (k === 'h1' && v) hashes.push(v);
  }

  if (!ts || hashes.length === 0) return false;

  // Reject replay attacks older than 5 minutes
  const tsSeconds = Number(ts);
  if (!Number.isFinite(tsSeconds) || Math.abs(Date.now() / 1000 - tsSeconds) > 300) {
    return false;
  }

  const signedPayload = `${ts}:${rawBody}`;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(webhookSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const macBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(signedPayload));
  const computedHex = [...new Uint8Array(macBuffer)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return hashes.some((h) => timingSafeEqual(h, computedHex));
}
