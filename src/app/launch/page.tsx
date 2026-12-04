import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { integrationStatus, siteUrl, checkoutMode, stripePriceId } from "@/lib/integrations";
import { PAID_PRODUCTS } from "@/lib/catalog";
import { constantTimeEqual } from "@/lib/security";
import { BUSINESS } from "@/lib/site";

export const metadata: Metadata = {
  title: "Launch checklist",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function Badge({ ready }: { ready: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${
        ready ? "bg-sage/15 text-sage" : "bg-clay/12 text-clay"
      }`}
    >
      {ready ? "connected" : "needs keys"}
    </span>
  );
}

export default async function LaunchPage() {
  const hdrs = await headers();
  const token = process.env.ADMIN_TOKEN;
  let allowed = process.env.NODE_ENV !== "production";
  if (token) {
    const auth = hdrs.get("authorization") || "";
    const provided = auth.startsWith("Bearer ") ? auth.slice("Bearer ".length).trim() : "";
    allowed = Boolean(provided && constantTimeEqual(provided, token));
  }
  if (!allowed) notFound();

  const rows = integrationStatus();
  const mode = checkoutMode();

  return (
    <section className="wrap max-w-4xl pt-14 pb-24">
      <p className="eyebrow">Owner only</p>
      <h1 className="mt-4 text-4xl">Launch checklist</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
        Every switch the store reads. Nothing secret is shown here — only whether a value is present.
        Full walkthrough: <code className="rounded bg-cream px-1.5 py-0.5 text-xs">docs/LAUNCH.md</code>.
      </p>

      <div className="mt-8 overflow-hidden rounded-xl border border-sandline">
        <table className="w-full text-sm">
          <thead className="bg-cream text-left text-[11px] uppercase tracking-[0.14em] text-muted">
            <tr>
              <th className="px-4 py-3">Integration</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Environment variables</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sandline">
            {rows.map((row) => (
              <tr key={row.name} className="align-top">
                <td className="px-4 py-4">
                  <p className="font-medium text-ink">{row.name}</p>
                  <p className="mt-1 text-xs text-muted">{row.note}</p>
                </td>
                <td className="px-4 py-4">
                  <Badge ready={row.ready} />
                  <p className="mt-1 text-xs text-muted">{row.mode}</p>
                </td>
                <td className="px-4 py-4">
                  <div className="flex flex-wrap gap-1">
                    {row.vars.map((v) => (
                      <code key={v} className="rounded bg-cream px-1.5 py-0.5 text-[11px] text-body">
                        {v}
                      </code>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
            <tr className="align-top">
              <td className="px-4 py-4">
                <p className="font-medium text-ink">Business details</p>
                <p className="mt-1 text-xs text-muted">
                  Shown on the terms and privacy pages. Required by EU/UK consumer law.
                </p>
              </td>
              <td className="px-4 py-4">
                <Badge ready={Boolean(BUSINESS.address)} />
              </td>
              <td className="px-4 py-4">
                <code className="rounded bg-cream px-1.5 py-0.5 text-[11px] text-body">
                  src/lib/site.ts → BUSINESS
                </code>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <div className="card p-5">
          <p className="text-sm font-semibold text-ink">Webhook endpoint</p>
          <p className="mt-1 break-all text-xs text-muted">{siteUrl()}/api/stripe/webhook</p>
          <p className="mt-1 break-all text-xs text-muted">{siteUrl()}/api/polar/webhook</p>
          <p className="mt-2 text-xs text-muted">
            Stripe: <code>checkout.session.completed</code> · Polar: <code>order.paid</code>
          </p>
        </div>
        <div className="card p-5">
          <p className="text-sm font-semibold text-ink">Checkout mode</p>
          <p className="mt-1 text-xs text-muted">
            {mode === "demo"
              ? "Demo — no payment is taken. Set STRIPE_SECRET_KEY or POLAR_ACCESS_TOKEN to go live."
              : `Live via ${mode}. Do one real test purchase with a low-value cart before advertising.`}
          </p>
        </div>
      </div>

      <h2 className="mt-12 text-2xl">Product price mapping</h2>
      <p className="mt-2 text-sm text-muted">
        Optional. Without these, checkout creates prices on the fly from the catalogue — fine to launch.
      </p>
      <div className="mt-4 overflow-hidden rounded-xl border border-sandline">
        <table className="w-full text-sm">
          <thead className="bg-cream text-left text-[11px] uppercase tracking-[0.14em] text-muted">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Stripe price</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sandline">
            {PAID_PRODUCTS.map((product) => (
              <tr key={product.slug}>
                <td className="px-4 py-3">{product.name}</td>
                <td className="px-4 py-3 text-xs text-muted">
                  {stripePriceId(product.slug) ? "set" : `STRIPE_PRICE_${product.slug.toUpperCase().replace(/-/g, "_")}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
