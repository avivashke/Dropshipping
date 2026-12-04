"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export const CONSENT_STORAGE_KEY = "quietfold_analytics_consent_v1";

export function hasAnalyticsConsent(): boolean {
  try {
    return localStorage.getItem(CONSENT_STORAGE_KEY) === "accepted";
  } catch {
    return false;
  }
}

export function CookieConsentBanner() {
  const { lang } = useI18n();
  const isHe = lang === "he";
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(CONSENT_STORAGE_KEY)) setVisible(true);
    } catch {}
  }, []);

  if (!visible) return null;

  const choose = (choice: "accepted" | "essential") => {
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, choice);
      window.dispatchEvent(new CustomEvent("quietfold:consent-changed", { detail: choice }));
    } catch {}
    setVisible(false);
  };

  return (
    <aside
      role="region"
      aria-label={isHe ? "העדפות פרטיות ועוגיות" : "Privacy and cookie preferences"}
      className="fixed bottom-4 start-4 end-24 z-40 max-w-xl rounded-2xl border border-sandline bg-cream p-4 text-xs text-ink shadow-xl"
    >
      <p className="leading-relaxed">
        {isHe ? (
          <>
            <strong>פרטיות ועוגיות (תיקון 13):</strong> עגלת הקניות נשמרת מקומית בדפדפן. כלי מדידה ושיווק (GA4, Meta Pixel,
            PostHog, IonBlink) נטענים <strong>אך ורק לאחר הסכמתך</strong>.
          </>
        ) : (
          <>
            <strong>Privacy &amp; Cookies (Israel Amendment 13):</strong> Shopping bag storage is essential. Analytics tags
            (GA4, Meta Pixel, PostHog, IonBlink) load <strong>only with your explicit consent</strong>.
          </>
        )}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => choose("accepted")}
          className="rounded-full bg-ink px-4 py-1.5 font-semibold text-paper hover:bg-[#3a352e]"
        >
          {isHe ? "אישור כולל מדידה" : "Accept all"}
        </button>
        <button
          type="button"
          onClick={() => choose("essential")}
          className="rounded-full border border-sandline bg-white px-4 py-1.5 font-medium text-ink hover:bg-paper"
        >
          {isHe ? "חיוני בלבד (ללא מעקב)" : "Essential only"}
        </button>
        <Link href="/privacy" className="font-semibold text-clay underline">
          {isHe ? "מדיניות פרטיות" : "Privacy policy"}
        </Link>
        <Link href="/cancel" className="font-semibold text-clay underline">
          {isHe ? "ביטול עסקה" : "Cancel order"}
        </Link>
      </div>
    </aside>
  );
}
