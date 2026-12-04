import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutSuccess } from "@/components/checkout-success";
import { IonBlinkIdentify } from "@/components/ionblink";
import { formatMoney, getProduct, type Product } from "@/lib/catalog";
import { downloadUrlFor } from "@/lib/token";
import { checkoutMode, hasPolar, hasStripe, originFromHeaders, polarServer, siteUrl } from "@/lib/integrations";
import { headers } from "next/headers";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Your files",
  robots: { index: false, follow: false },
};

type Search = {
  session_id?: string;
  demo?: string;
  items?: string;
  ls?: string;
  polar?: string;
  checkout_id?: string;
};

async function loadStripeOrder(sessionId: string): Promise<{ paid: boolean; products: Product[]; total: number } | null> {
  if (!hasStripe()) return null;
  try {
    const response = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      { headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` }, cache: "no-store" },
    );
    if (!response.ok) return null;
    const session = (await response.json()) as {
      payment_status?: string;
      amount_total?: number;
      metadata?: { items?: string };
    };
    const slugs = (() => {
      try {
        const parsed = JSON.parse(session.metadata?.items || "[]") as { slug: string }[];
        return parsed.map((line) => line.slug);
      } catch {
        return [];
      }
    })();
    const products = slugs
      .map((slug) => getProduct(slug))
      .filter((product): product is Product => Boolean(product));
    return {
      paid: session.payment_status === "paid",
      products,
      total: session.amount_total ?? products.reduce((sum, product) => sum + product.price, 0),
    };
  } catch {
    return null;
  }
}

async function loadPolarOrder(
  checkoutId: string,
): Promise<{ paid: boolean; products: Product[]; total: number } | null> {
  if (!hasPolar()) return null;
  try {
    const response = await fetch(`${polarServer()}/v1/checkouts/${encodeURIComponent(checkoutId)}`, {
      headers: { Authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}`, Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return null;
    const checkout = (await response.json()) as {
      status?: string;
      total_amount?: number;
      metadata?: { items?: string };
    };
    const slugs = (() => {
      try {
        return (JSON.parse(checkout.metadata?.items || "[]") as { slug: string }[]).map((line) => line.slug);
      } catch {
        return [];
      }
    })();
    const products = slugs
      .map((slug) => getProduct(slug))
      .filter((product): product is Product => Boolean(product));
    return {
      paid: checkout.status === "succeeded",
      products,
      total: checkout.total_amount ?? products.reduce((sum, product) => sum + product.price, 0),
    };
  } catch {
    return null;
  }
}

export default async function SuccessPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const origin = originFromHeaders(await headers());
  const mode = checkoutMode();
  const isDemo = params.demo === "1" && mode === "demo";
  const isLemon = params.ls === "1" && mode === "lemonsqueezy";
  const isPolar = params.polar === "1" && mode === "polar";
  const orderRef = params.session_id || params.checkout_id || `demo_${Date.now().toString(36)}`;

  let products: Product[] = [];
  let total = 0;
  let paid = isLemon;

  if (isDemo) {
    products = (params.items || "")
      .split(",")
      .map((slug) => getProduct(slug.trim()))
      .filter((product): product is Product => Boolean(product));
    total = products.reduce((sum, product) => sum + product.price, 0);
    paid = true;
  } else if (params.session_id) {
    const order = await loadStripeOrder(params.session_id);
    if (order) {
      products = order.products;
      total = order.total;
      paid = order.paid;
    }
  } else if (isPolar && params.checkout_id) {
    const order = await loadPolarOrder(params.checkout_id);
    if (order) {
      products = order.products;
      total = order.total;
      paid = order.paid;
    }
  }

  const links = paid
    ? await Promise.all(
        products.map(async (product) => ({
          product,
          a4: await downloadUrlFor([product.slug], orderRef, "a4", origin),
          letter: await downloadUrlFor([product.slug], orderRef, "letter", origin),
        })),
      )
    : [];

  return (
    <section className="wrap max-w-3xl pt-14 pb-24">
      <CheckoutSuccess total={total} />
      {paid ? <IonBlinkIdentify user={{ id: orderRef }} /> : null}

      {isDemo ? (
        <p className="mb-6 rounded-lg border border-clay/30 bg-clay/10 px-4 py-3 text-xs text-clay">
          Demo checkout: no card was charged. This is the real delivery flow — swap in your payment
          keys and the same pages hand over the files after a live payment.
        </p>
      ) : null}

      <p className="eyebrow">{paid ? "Order complete" : "Payment pending"}</p>
      <h1 className="mt-4 text-4xl sm:text-5xl">
        {paid ? "Your files are ready." : "Waiting on the payment provider."}
      </h1>

      {paid ? (
        <>
          <p className="mt-4 text-[15px] leading-relaxed text-body">
            Thank you. Download below, or open the email we just sent — both work, and the links stay
            valid for seven days. Nothing expires after that: keep the PDF and print it forever.
          </p>

          <div className="mt-8 space-y-4">
            {links.map(({ product, a4, letter }) => (
              <div key={product.slug} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-display text-lg text-ink">{product.name}</p>
                  <p className="text-xs text-muted">{product.pageCount} pages · PDF</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a href={a4} className="btn btn-primary !px-4 !py-2.5 text-xs">
                    Download A4
                  </a>
                  <a href={letter} className="btn btn-ghost !px-4 !py-2.5 text-xs">
                    US Letter
                  </a>
                </div>
              </div>
            ))}
          </div>

          {isLemon ? (
            <p className="mt-6 rounded-lg bg-cream px-4 py-3 text-xs text-muted">
              Lemon Squeezy will also email you a receipt with the files attached to that order.
            </p>
          ) : null}

          {isPolar ? (
            <p className="mt-6 rounded-lg bg-cream px-4 py-3 text-xs text-muted">
              Polar is the seller of record for this order, so your receipt and any VAT invoice come from
              them — and the same links are on their way to your inbox.
            </p>
          ) : null}

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <div className="card p-5">
              <p className="text-sm font-semibold text-ink">Reference</p>
              <p className="mt-1 break-all text-xs text-muted">{orderRef}</p>
              <p className="mt-3 text-sm font-semibold text-ink">Total</p>
              <p className="mt-1 text-sm text-muted">{formatMoney(total)}</p>
            </div>
            <div className="card p-5">
              <p className="text-sm font-semibold text-ink">Something wrong?</p>
              <p className="mt-1 text-sm text-muted">
                Email{" "}
                <a href={`mailto:${SITE.supportEmail}`} className="text-clay underline underline-offset-4">
                  {SITE.supportEmail}
                </a>{" "}
                with the reference above. {SITE.guaranteeDays}-day refund, no questions.
              </p>
            </div>
          </div>

          <div className="mt-10 rounded-xl bg-cream p-6">
            <p className="text-sm font-semibold text-ink">Printing tips</p>
            <ul className="mt-2 space-y-1 text-sm text-muted">
              <li>· Print at 100% scale, not &ldquo;fit to page&rdquo;.</li>
              <li>· A4 on European paper, US Letter on 8.5 × 11 in.</li>
              <li>· 80–100 gsm paper works for everything except fountain pens.</li>
            </ul>
          </div>
        </>
      ) : (
        <>
          <p className="mt-4 text-[15px] leading-relaxed text-body">
            We could not confirm the payment yet. If you have just paid, wait a minute and refresh —
            or check your email for the receipt from our payment provider.
          </p>
          <p className="mt-2 text-xs text-muted">
            Order reference: <span className="break-all">{orderRef}</span> · Store: {siteUrl()}
          </p>
        </>
      )}

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/shop" className="btn btn-ghost">
          Back to the studio
        </Link>
        <Link href="/faq" className="btn btn-ghost">
          Printing questions
        </Link>
      </div>
    </section>
  );
}
