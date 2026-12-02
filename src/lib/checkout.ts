import { getProduct, type CartLine } from "./catalog";
import {
  checkoutMode,
  lemonVariantId,
  polarProductId,
  polarServer,
  siteUrl,
  stripePriceId,
} from "./integrations";

export type CheckoutResult = { url: string; provider: string } | { error: string };

type Line = { slug: string; qty: number };

export function sanitizeLines(input: unknown): Line[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((raw) => {
      const item = raw as Partial<CartLine>;
      const product = typeof item?.slug === "string" ? getProduct(item.slug) : undefined;
      if (!product || product.price <= 0) return null;
      const qty = Math.min(5, Math.max(1, Math.floor(Number(item.qty) || 1)));
      return { slug: product.slug, qty };
    })
    .filter((v): v is Line => Boolean(v));
}

export function orderId(): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `qf_${Date.now().toString(36)}${random}`;
}

export async function createCheckout(lines: Line[], origin?: string): Promise<CheckoutResult> {
  if (!lines.length) return { error: "Your cart is empty." };
  const mode = checkoutMode();
  const base = (origin || siteUrl()).replace(/\/+$/, "");
  const id = orderId();
  const items = lines
    .map((l) => ({ product: getProduct(l.slug)!, qty: l.qty }))
    .filter((l) => Boolean(l.product));

  if (mode === "demo") {
    const query = lines.map((l) => l.slug).join(",");
    return { url: `${base}/checkout/success?demo=1&items=${encodeURIComponent(query)}`, provider: "demo" };
  }

  if (mode === "stripe") {
    const body = new URLSearchParams();
    body.set("mode", "payment");
    body.set("success_url", `${base}/checkout/success?session_id={CHECKOUT_SESSION_ID}`);
    body.set("cancel_url", `${base}/shop`);
    body.set("customer_creation", "always");
    body.set("allow_promotion_codes", "true");
    body.set("billing_address_collection", "auto");
    body.set("metadata[items]", JSON.stringify(lines));
    body.set("metadata[order]", id);

    items.forEach((item, index) => {
      const priceId = stripePriceId(item.product.slug);
      if (priceId) {
        body.set(`line_items[${index}][price]`, priceId);
      } else {
        body.set(`line_items[${index}][price_data][currency]`, "usd");
        body.set(`line_items[${index}][price_data][product_data][name]`, item.product.name);
        body.set(
          `line_items[${index}][price_data][product_data][description]`,
          `${item.product.pageCount} printable pages · A4 + US Letter`,
        );
        body.set(`line_items[${index}][price_data][unit_amount]`, String(item.product.price));
      }
      body.set(`line_items[${index}][quantity]`, String(item.qty));
    });

    const encoded = body.toString().replace(/%7BCHECKOUT_SESSION_ID%7D/gi, "{CHECKOUT_SESSION_ID}");

    const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: encoded,
    });
    const data = (await response.json()) as { url?: string; error?: { message?: string } };
    if (!response.ok || !data.url) {
      console.error("stripe_checkout_failed", response.status, data?.error?.message);
      return { error: data?.error?.message || "Payment provider error. Please try again." };
    }
    return { url: data.url, provider: "stripe" };
  }

  // Polar: merchant of record. A checkout takes one product, so a multi-item
  // bag is pointed at the Complete Collection (same shape as Lemon Squeezy).
  if (mode === "polar") {
    if (lines.length > 1) {
      return {
        error:
          "Polar checkout handles one product at a time — take the Complete Collection to buy everything at once, or switch CHECKOUT_PROVIDER to stripe.",
      };
    }
    const productId = polarProductId(lines[0].slug);
    if (!productId) {
      return {
        error: `Missing POLAR_PRODUCT_${lines[0].slug.toUpperCase().replace(/-/g, "_")} for this product. Run: bun run ops payments polar`,
      };
    }

    const response = await fetch(`${polarServer()}/v1/checkouts`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}`,
      },
      body: JSON.stringify({
        products: [productId],
        success_url: `${base}/checkout/success?polar=1&checkout_id={CHECKOUT_ID}`,
        metadata: { order: id, items: JSON.stringify(lines) },
        allow_discount_codes: true,
      }),
    });
    const data = (await response.json()) as { url?: string; detail?: unknown };
    if (!response.ok || !data.url) {
      console.error("polar_checkout_failed", response.status, data?.detail);
      return { error: "Payment provider error. Please try again." };
    }
    return { url: data.url.replace("%7BCHECKOUT_ID%7D", "{CHECKOUT_ID}"), provider: "polar" };
  }

  // Lemon Squeezy (legacy): they stopped taking new stores in November 2026
  // and stop processing on 31 March 2027. Kept only for existing accounts.
  if (lines.length > 1) {
    return {
      error:
        "Lemon Squeezy checkout handles one product at a time — take the Complete Collection to buy everything at once, or switch CHECKOUT_PROVIDER to stripe.",
    };
  }
  const variant = lemonVariantId(lines[0].slug);
  if (!variant) {
    return {
      error: `Missing LEMONSQUEEZY_VARIANT_${lines[0].slug.toUpperCase().replace(/-/g, "_")} for this product.`,
    };
  }

  const response = await fetch("https://api.lemonsqueezy.com/v1/checkouts", {
    method: "POST",
    headers: {
      Accept: "application/vnd.api+json",
      "Content-Type": "application/vnd.api+json",
      Authorization: `Bearer ${process.env.LEMONSQUEEZY_API_KEY}`,
    },
    body: JSON.stringify({
      data: {
        type: "checkouts",
        attributes: {
          product_options: {
            redirect_url: `${base}/checkout/success?ls=1`,
            receipt_link_url: `${base}/checkout/success?ls=1`,
          },
          checkout_data: { custom: { order: id, items: lines.map((l) => l.slug).join(",") } },
          expires_at: null,
        },
        relationships: {
          store: { data: { type: "stores", id: process.env.LEMONSQUEEZY_STORE_ID } },
          variant: { data: { type: "variants", id: variant } },
        },
      },
    }),
  });

  const data = (await response.json()) as {
    data?: { attributes?: { url?: string } };
    errors?: { detail?: string }[];
  };
  const url = data?.data?.attributes?.url;
  if (!response.ok || !url) {
    console.error("lemonsqueezy_checkout_failed", response.status, data?.errors);
    return { error: data?.errors?.[0]?.detail || "Payment provider error. Please try again." };
  }
  return { url, provider: "lemonsqueezy" };
}
