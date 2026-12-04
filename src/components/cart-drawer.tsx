"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "./cart";
import { formatMoney, getProduct } from "@/lib/catalog";
import { useI18n } from "@/lib/i18n";
import { track } from "@/lib/track";

export function CartDrawer() {
  const { lines, open, setOpen, setQty, remove, subtotal, saving, clear } = useCart();
  const { lang } = useI18n();
  const isHe = lang === "he";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [digitalWaiverAccepted, setDigitalWaiverAccepted] = useState(false);
  const asideRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const focusables = asideRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input, [tabindex]:not([tabindex="-1"])',
    );
    focusables?.[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      } else if (event.key === "Tab" && focusables && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus();
    };
  }, [open, setOpen]);

  async function checkout() {
    if (!digitalWaiverAccepted) {
      setError(
        isHe
          ? "יש לאשר הסכמה לאספקה דיגיטלית מיידית טרם התשלום."
          : "Please confirm immediate digital delivery before continuing to checkout.",
      );
      return;
    }
    setBusy(true);
    setError(null);
    track("begin_checkout", {
      value: subtotal,
      currency: "USD",
      items: lines.map((line) => line.slug).join(","),
    });
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: lines, digitalWaiverAccepted }),
      });
      const data = (await response.json()) as { url?: string; error?: string };
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setError(data.error || "Checkout is unavailable right now. Please try again.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Your bag">
      <button
        type="button"
        aria-label="Close bag"
        onClick={() => setOpen(false)}
        className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]"
      />
      <aside ref={asideRef} className="relative flex h-full w-full max-w-md flex-col bg-cream shadow-2xl">
        <div className="flex items-center justify-between border-b border-sandline px-6 py-5">
          <div>
            <p className="eyebrow">Your bag</p>
            <p className="mt-1 font-display text-xl">Ready when you are</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-sm text-muted hover:text-ink"
          >
            Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {lines.length === 0 ? (
            <div className="pt-10 text-center">
              <p className="font-display text-lg">Nothing here yet.</p>
              <p className="mt-2 text-sm text-muted">Every planner is a PDF you keep forever.</p>
              <Link href="/shop" onClick={() => setOpen(false)} className="btn btn-primary mt-6">
                Browse the studio
              </Link>
            </div>
          ) : (
            <ul className="space-y-5">
              {lines.map((line) => {
                const product = getProduct(line.slug);
                if (!product) return null;
                return (
                  <li key={line.slug} className="flex gap-4 border-b border-sandline/70 pb-5">
                    <div className="h-20 w-16 shrink-0 overflow-hidden rounded-[3px] border border-sandline bg-[#fffdf8] p-1">
                      <img src={product.image} alt="" className="h-full w-full object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <Link
                          href={`/product/${product.slug}`}
                          onClick={() => setOpen(false)}
                          className="text-sm font-medium text-ink hover:text-clay"
                        >
                          {product.name}
                        </Link>
                        <span className="text-sm text-ink">{formatMoney(product.price * line.qty)}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {product.pageCount} pages · PDF · A4 + Letter
                      </p>
                      <div className="mt-3 flex items-center gap-3">
                        <div className="inline-flex items-center rounded-full border border-sandline">
                          <button
                            type="button"
                            onClick={() => setQty(line.slug, line.qty - 1)}
                            className="px-3 py-1 text-sm text-muted hover:text-ink"
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>
                          <span className="min-w-5 text-center text-xs">{line.qty}</span>
                          <button
                            type="button"
                            onClick={() => setQty(line.slug, line.qty + 1)}
                            className="px-3 py-1 text-sm text-muted hover:text-ink"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(line.slug)}
                          className="text-xs text-muted underline underline-offset-4 hover:text-clay"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {lines.length > 0 ? (
          <div className="border-t border-sandline bg-paper px-6 py-5">
            {saving > 0 ? (
              <div className="mb-3 flex items-center justify-between text-xs text-sage">
                <span>You save</span>
                <span>{formatMoney(saving)}</span>
              </div>
            ) : null}
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">{isHe ? "סכום ביניים" : "Subtotal"}</span>
              <span className="font-display text-xl text-ink">{formatMoney(subtotal)}</span>
            </div>
            <p className="mt-1 text-[11px] text-muted">
              {isHe
                ? 'חיוב ב-USD (שווה ערך בש"ח ו-18% מע"מ ככל שחל יוצגו בקופה). הורדת PDF מיידית.'
                : "USD shown; indicative ILS & applicable VAT (18% where applicable) calculated at checkout."}
            </p>

            <label className="mt-3 flex items-start gap-2 rounded-xl border border-sandline bg-white p-2.5 text-[11px] leading-snug text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={digitalWaiverAccepted}
                onChange={(e) => setDigitalWaiverAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-ink"
              />
              <span>
                {isHe
                  ? "אני מבקש/ת אספקה דיגיטלית מיידית של קבצי ה-PDF ומודע/ת לתנאי ביטול עסקת תוכן דיגיטלי (תקנה 6(א)(8) — בנוסף להתחייבות החזר תוך 30 יום)."
                  : "I request immediate digital PDF delivery and acknowledge our Terms & Refund Policy (plus our 30-day money-back guarantee)."}
              </span>
            </label>

            {error ? (
              <p role="alert" className="mt-3 rounded-lg bg-clay/10 px-3 py-2 text-xs text-clay">{error}</p>
            ) : null}

            <button
              type="button"
              onClick={checkout}
              disabled={busy || !digitalWaiverAccepted}
              className="btn btn-primary mt-4 w-full disabled:opacity-60"
            >
              {busy ? "Opening checkout…" : isHe ? "מעבר לתשלום מאובטח" : "Checkout securely"}
            </button>
            <button
              type="button"
              onClick={() => clear()}
              className="mt-2 w-full text-center text-[11px] text-muted hover:text-ink"
            >
              Empty bag
            </button>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
