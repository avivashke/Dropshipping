export type CheckoutMode = "stripe" | "polar" | "lemonsqueezy" | "demo";

export function siteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

/**
 * The origin to build redirects and download links with. Prefers the
 * configured canonical URL, otherwise derives it from the request so a
 * missing env var can never send a buyer to localhost.
 */
export function originFromHeaders(headers: Headers): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/+$/, "");
  const host = headers.get("x-forwarded-host") || headers.get("host");
  if (!host) return "http://localhost:3000";
  const proto =
    headers.get("x-forwarded-proto") ||
    (/^(localhost|127\.|\[::1\])/.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}

export function hasStripe(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function hasLemonSqueezy(): boolean {
  return Boolean(process.env.LEMONSQUEEZY_API_KEY && process.env.LEMONSQUEEZY_STORE_ID);
}

/** Polar is the merchant of record: they collect and remit VAT / sales tax. */
export function hasPolar(): boolean {
  return Boolean(process.env.POLAR_ACCESS_TOKEN);
}

/** Sandbox for testing, production by default. */
export function polarServer(): string {
  return (process.env.POLAR_ENVIRONMENT || "").trim().toLowerCase() === "sandbox"
    ? "https://sandbox-api.polar.sh"
    : "https://api.polar.sh";
}

export function checkoutMode(): CheckoutMode {
  const preferred = (process.env.CHECKOUT_PROVIDER || "").trim().toLowerCase();
  if (preferred === "stripe") return hasStripe() ? "stripe" : "demo";
  if (preferred === "polar") return hasPolar() ? "polar" : "demo";
  if (preferred === "lemonsqueezy") return hasLemonSqueezy() ? "lemonsqueezy" : "demo";
  if (hasStripe()) return "stripe";
  if (hasPolar()) return "polar";
  if (hasLemonSqueezy()) return "lemonsqueezy";
  return "demo";
}

export function hasEmail(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

/** The support agent's own inbox; set AGENTMAIL_API_KEY to turn it on. */
export function hasAgentMail(): boolean {
  return Boolean(process.env.AGENTMAIL_API_KEY);
}

/** Without the signing secret the reply webhook stays closed (503). */
export function hasAgentMailWebhook(): boolean {
  return Boolean(process.env.AGENTMAIL_API_KEY && process.env.AGENTMAIL_WEBHOOK_SECRET);
}

export function analyticsConfig() {
  return {
    ga: process.env.NEXT_PUBLIC_GA_ID || "",
    metaPixel: process.env.NEXT_PUBLIC_META_PIXEL_ID || "",
    posthogKey: process.env.NEXT_PUBLIC_POSTHOG_KEY || "",
    posthogHost: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
    ionblink: process.env.NEXT_PUBLIC_IONBLINK_KEY || "",
  };
}

const keyFor = (slug: string) => slug.toUpperCase().replace(/-/g, "_");

export function stripePriceId(slug: string): string | undefined {
  return process.env[`STRIPE_PRICE_${keyFor(slug)}`] || undefined;
}

export function polarProductId(slug: string): string | undefined {
  return process.env[`POLAR_PRODUCT_${keyFor(slug)}`] || undefined;
}

export function lemonVariantId(slug: string): string | undefined {
  return process.env[`LEMONSQUEEZY_VARIANT_${keyFor(slug)}`] || undefined;
}

/** Status of every integration, for the owner's /launch checklist. */
export function integrationStatus() {
  return [
    {
      name: "Checkout",
      mode: checkoutMode(),
      ready: checkoutMode() !== "demo",
      vars: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "POLAR_ACCESS_TOKEN", "POLAR_WEBHOOK_SECRET"],
      note:
        checkoutMode() === "demo"
          ? "Demo mode: orders complete without charging and the delivery flow is fully exercised."
          : checkoutMode() === "polar"
            ? "Live via Polar — merchant of record, so VAT and sales tax are remitted for you."
            : "Live checkout is configured.",
    },
    {
      name: "Order email",
      mode: hasEmail() ? "resend" : "off",
      ready: hasEmail(),
      vars: ["RESEND_API_KEY", "RESEND_FROM"],
      note: hasEmail()
        ? "Receipts and download links are emailed to buyers."
        : "Off: buyers still get their links on the confirmation page, but no email is sent.",
    },
    {
      name: "Support agent",
      mode: hasAgentMailWebhook() ? "agentmail" : hasAgentMail() ? "inbox only" : "off",
      ready: hasAgentMailWebhook(),
      vars: ["AGENTMAIL_API_KEY", "AGENTMAIL_WEBHOOK_SECRET"],
      note: hasAgentMailWebhook()
        ? "Customer replies are answered from the store's own inbox via /api/agentmail/webhook."
        : hasAgentMail()
          ? "Inbox and sending are live; add AGENTMAIL_WEBHOOK_SECRET to answer replies automatically."
          : "Off: replies to receipts land in a normal mailbox. Add an AgentMail key and webhook secret to answer them automatically.",
    },
    {
      name: "Download signing",
      mode: process.env.DOWNLOAD_SECRET ? "set" : "development",
      ready: Boolean(process.env.DOWNLOAD_SECRET && process.env.DOWNLOAD_SECRET.length >= 24),
      vars: ["DOWNLOAD_SECRET"],
      note: "Signs the private PDF links. Generate one with: openssl rand -hex 32",
    },
    {
      name: "Analytics",
      mode: analyticsConfig().ga || analyticsConfig().posthogKey || analyticsConfig().metaPixel ? "on" : "off",
      ready: Boolean(analyticsConfig().ga || analyticsConfig().posthogKey || analyticsConfig().metaPixel),
      vars: ["NEXT_PUBLIC_GA_ID", "NEXT_PUBLIC_POSTHOG_KEY", "NEXT_PUBLIC_META_PIXEL_ID"],
      note: "Page views and checkout events are sent only to the tags you configure.",
    },
    {
      name: "IonBlink",
      mode: analyticsConfig().ionblink ? "on" : "off",
      ready: Boolean(analyticsConfig().ionblink),
      vars: ["NEXT_PUBLIC_IONBLINK_KEY"],
      note: "Sessions, replays and UX issues. Inputs stay masked; buyers are named by order reference.",
    },
    {
      name: "Canonical URL",
      mode: siteUrl(),
      ready: Boolean(process.env.NEXT_PUBLIC_SITE_URL && !siteUrl().includes("localhost")),
      vars: ["NEXT_PUBLIC_SITE_URL"],
      note: "Used in checkout redirects, emails and download links.",
    },
  ];
}
