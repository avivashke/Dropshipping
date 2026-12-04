"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

interface A11yPrefs {
  fontScale: number;
  highContrast: boolean;
  highlightLinks: boolean;
  reduceMotion: boolean;
  readableFont: boolean;
}

const KEY = "quietfold_a11y_v1";
const DEFAULTS: A11yPrefs = {
  fontScale: 100,
  highContrast: false,
  highlightLinks: false,
  reduceMotion: false,
  readableFont: false,
};

function loadPrefs(): A11yPrefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const p = JSON.parse(raw) as Partial<A11yPrefs>;
    return {
      fontScale: typeof p.fontScale === "number" ? Math.min(140, Math.max(90, p.fontScale)) : 100,
      highContrast: Boolean(p.highContrast),
      highlightLinks: Boolean(p.highlightLinks),
      reduceMotion: Boolean(p.reduceMotion),
      readableFont: Boolean(p.readableFont),
    };
  } catch {
    return DEFAULTS;
  }
}

function applyPrefs(p: A11yPrefs) {
  const root = document.documentElement;
  root.style.fontSize = `${p.fontScale}%`;
  root.setAttribute("data-a11y-contrast", String(p.highContrast));
  root.setAttribute("data-a11y-links", String(p.highlightLinks));
  root.setAttribute("data-a11y-motion", String(p.reduceMotion));
  root.setAttribute("data-a11y-font", String(p.readableFont));
}

export function AccessibilityWidget() {
  const { lang } = useI18n();
  const isHe = lang === "he";
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<A11yPrefs>(DEFAULTS);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const p = loadPrefs();
    setPrefs(p);
    applyPrefs(p);
  }, []);

  useEffect(() => {
    applyPrefs(prefs);
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch {}
  }, [prefs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === "a" || e.key === "A")) {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="fixed bottom-4 end-4 z-50">
      <button
        ref={btnRef}
        type="button"
        aria-expanded={open}
        aria-controls="qf-a11y-panel"
        aria-label={isHe ? "תפריט נגישות (Alt+A)" : "Accessibility tools (Alt+A)"}
        onClick={() => setOpen((v) => !v)}
        className="rounded-full bg-ink px-4 py-2.5 text-xs font-bold text-paper shadow-lg hover:bg-[#3a352e]"
      >
        ♿ {isHe ? "נגישות" : "Accessibility"}
      </button>

      {open && (
        <div
          id="qf-a11y-panel"
          role="dialog"
          aria-modal="false"
          aria-label={isHe ? 'התאמות נגישות לפי ת"י 5568' : "IS 5568 Accessibility Tools"}
          className="mt-2 w-72 rounded-2xl border border-sandline bg-cream p-4 text-xs text-ink shadow-2xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-ink">
              {isHe ? 'התאמות נגישות (ת"י 5568)' : "Accessibility (IS 5568 / AA)"}
            </h2>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                btnRef.current?.focus();
              }}
              aria-label={isHe ? "סגור תפריט נגישות" : "Close menu"}
              className="rounded-lg px-2 py-1 text-body hover:bg-paper"
            >
              ✕
            </button>
          </div>
          <div className="grid gap-2">
            <div className="flex items-center justify-between rounded-xl border border-sandline bg-white px-3 py-2">
              <span>{isHe ? `גודל טקסט (${prefs.fontScale}%)` : `Text scale (${prefs.fontScale}%)`}</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, fontScale: Math.max(90, p.fontScale - 10) }))}
                  className="rounded border border-sandline px-2 py-1 font-bold"
                  aria-label="Decrease text scale"
                >
                  A−
                </button>
                <button
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, fontScale: Math.min(140, p.fontScale + 10) }))}
                  className="rounded border border-sandline px-2 py-1 font-bold"
                  aria-label="Increase text scale"
                >
                  A+
                </button>
              </div>
            </div>

            <button
              type="button"
              aria-pressed={prefs.highContrast}
              onClick={() => setPrefs((p) => ({ ...p, highContrast: !p.highContrast }))}
              className={`rounded-xl border px-3 py-2 text-start font-medium ${
                prefs.highContrast ? "border-ink bg-ink text-paper" : "border-sandline bg-white"
              }`}
            >
              {isHe ? "ניגודיות גבוהה" : "High contrast"}
            </button>

            <button
              type="button"
              aria-pressed={prefs.highlightLinks}
              onClick={() => setPrefs((p) => ({ ...p, highlightLinks: !p.highlightLinks }))}
              className={`rounded-xl border px-3 py-2 text-start font-medium ${
                prefs.highlightLinks ? "border-ink bg-ink text-paper" : "border-sandline bg-white"
              }`}
            >
              {isHe ? "הדגשת קישורים" : "Highlight links"}
            </button>

            <button
              type="button"
              aria-pressed={prefs.reduceMotion}
              onClick={() => setPrefs((p) => ({ ...p, reduceMotion: !p.reduceMotion }))}
              className={`rounded-xl border px-3 py-2 text-start font-medium ${
                prefs.reduceMotion ? "border-ink bg-ink text-paper" : "border-sandline bg-white"
              }`}
            >
              {isHe ? "עצירת אנימציות" : "Pause animations"}
            </button>

            <button
              type="button"
              aria-pressed={prefs.readableFont}
              onClick={() => setPrefs((p) => ({ ...p, readableFont: !p.readableFont }))}
              className={`rounded-xl border px-3 py-2 text-start font-medium ${
                prefs.readableFont ? "border-ink bg-ink text-paper" : "border-sandline bg-white"
              }`}
            >
              {isHe ? "גופן קריא" : "Readable font"}
            </button>

            <div className="mt-1 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setPrefs(DEFAULTS)}
                className="rounded-lg border border-sandline px-2.5 py-1.5 font-medium"
              >
                {isHe ? "איפוס" : "Reset"}
              </button>
              <Link
                href="/accessibility"
                onClick={() => setOpen(false)}
                className="font-semibold text-clay underline"
              >
                {isHe ? "הצהרת נגישות" : "Accessibility statement"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
