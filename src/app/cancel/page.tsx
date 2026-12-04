"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";

export default function CancelOrderPage() {
  const { lang } = useI18n();
  const isHe = lang === "he";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [orderReference, setOrderReference] = useState("");
  const [eligibility, setEligibility] = useState<"standard_14d" | "protected_4m">("standard_14d");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ confirmationId: string; receivedAt: string } | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, orderReference, eligibility, notes }),
      });
      const data = (await res.json()) as { confirmationId?: string; receivedAt?: string; error?: string };
      if (!res.ok || !data.confirmationId) {
        setError(data.error || "Cancellation submission failed.");
        return;
      }
      setResult({ confirmationId: data.confirmationId, receivedAt: data.receivedAt || new Date().toISOString() });
    } catch {
      setError("Network error while submitting cancellation notice.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="wrap max-w-2xl pt-12 pb-24" dir={isHe ? "rtl" : "ltr"}>
      <p className="eyebrow">
        {isHe ? "חוק הגנת הצרכן · סעיף 14ט" : "Israeli Consumer Protection Law · §14ט"}
      </p>
      <h1 className="mt-3 text-4xl">
        {isHe ? "ביטול עסקה והחזר כספי" : "Cancel an Order / Request a Refund"}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        {isHe
          ? "בהתאם לחוק הגנת הצרכן (סעיפים 14ג–14ה ו-14ג1) ולהתחייבות Quietfold ל-30 יום החזר מלא, ניתן להגיש כאן הודעת ביטול מקוונת (עד 14 יום / 30 יום באחריות החנות, או עד 4 חודשים לאזרח ותיק 65+, אדם עם מוגבלות ועולה חדש)."
          : "Submit an online transaction cancellation notice under Israeli Consumer Protection Law §§14ג–14ט (plus our 30-day no-questions-asked guarantee, or 4 months for eligible protected consumers under §14ג1). Direct email: avivashke95@gmail.com."}
      </p>

      <div className="card mt-8 p-6 sm:p-8">
        {result ? (
          <div role="status" className="space-y-2 rounded-xl border border-sage bg-paper p-5 text-sm text-ink">
            <p className="font-semibold">
              {isHe ? "הודעת הביטול נקלטה ונרשמה במערכת." : "Cancellation request registered."}
            </p>
            <p>
              {isHe ? "מספר אסמכתא:" : "Reference ID:"} <code>{result.confirmationId}</code>
            </p>
            <p className="text-xs text-muted">{result.receivedAt}</p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label htmlFor="qf-cxl-name" className="mb-1 block text-xs font-semibold text-ink">
                {isHe ? "שם מלא" : "Full name"}
              </label>
              <input
                id="qf-cxl-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-sandline bg-[#fffdf8] px-4 py-2.5 text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="qf-cxl-email" className="mb-1 block text-xs font-semibold text-ink">
                {isHe ? 'כתובת דוא"ל של הרכישה' : "Order email address"}
              </label>
              <input
                id="qf-cxl-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-sandline bg-[#fffdf8] px-4 py-2.5 text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="qf-cxl-ref" className="mb-1 block text-xs font-semibold text-ink">
                {isHe ? "מספר הזמנה (cs_ / qf_)" : "Order reference (cs_ / qf_)"}
              </label>
              <input
                id="qf-cxl-ref"
                required
                value={orderReference}
                onChange={(e) => setOrderReference(e.target.value)}
                className="w-full rounded-xl border border-sandline bg-[#fffdf8] px-4 py-2.5 text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="qf-cxl-elig" className="mb-1 block text-xs font-semibold text-ink">
                {isHe ? "סוג בקשה / זכאות" : "Request basis"}
              </label>
              <select
                id="qf-cxl-elig"
                value={eligibility}
                onChange={(e) => setEligibility(e.target.value as "standard_14d" | "protected_4m")}
                className="w-full rounded-xl border border-sandline bg-[#fffdf8] px-4 py-2.5 text-sm text-ink"
              >
                <option value="standard_14d">
                  {isHe ? "בקשה רגילה / אחריות 30 יום" : "Standard (§14ג / 30-day guarantee)"}
                </option>
                <option value="protected_4m">
                  {isHe ? "אזרח ותיק (65+), אדם עם מוגבלות או עולה חדש — 4 חודשים (§14ג1)" : "Senior 65+, Disability or New Immigrant — 4 months (§14ג1)"}
                </option>
              </select>
            </div>

            <div>
              <label htmlFor="qf-cxl-notes" className="mb-1 block text-xs font-semibold text-ink">
                {isHe ? "הערות (אופציונלי)" : "Notes (optional)"}
              </label>
              <textarea
                id="qf-cxl-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-sandline bg-[#fffdf8] px-4 py-2.5 text-sm text-ink"
              />
            </div>

            {error ? <p role="alert" className="text-xs text-clay">{error}</p> : null}

            <button type="submit" disabled={busy} className="btn btn-primary w-full disabled:opacity-60">
              {busy
                ? (isHe ? "שולח..." : "Submitting…")
                : (isHe ? "שליחת בקשת ביטול עסקה" : "Submit cancellation notice")}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
