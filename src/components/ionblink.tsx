"use client";

import Script from "next/script";
import { useEffect } from "react";

/** The identity IonBlink joins sessions under. Never an email as `id`, never typed values. */
export type IonBlinkUser = { id: string; email?: string; name?: string };

declare global {
  interface Window {
    ionblink?: { set: (identity: Record<string, unknown>) => void; reset: () => void };
  }
}

/**
 * Loads the IonBlink SDK with the store's public key (Settings → Sites in the
 * IonBlink dashboard). Renders nothing until NEXT_PUBLIC_IONBLINK_KEY is set.
 */
export function IonBlinkScript({ siteKey }: { siteKey: string }) {
  if (!siteKey) return null;
  return (
    <Script
      id="ionblink"
      src="https://api.ionblink.com/sdk/v1.js"
      strategy="afterInteractive"
      {...({ "data-key": siteKey } as Record<string, string>)}
    />
  );
}

/**
 * Names the person in IonBlink once the SDK is on the page. The store has no
 * accounts, so the confirmation page passes the order reference — the only
 * identity a guest buyer has. Masking stays IonBlink's default.
 */
export function IonBlinkIdentify({ user }: { user: IonBlinkUser }) {
  const { id, email, name } = user;

  useEffect(() => {
    if (!id) return;
    const identity: Record<string, string> = { id };
    if (email) identity.email = email;
    if (name) identity.name = name;

    const identify = () => {
      if (!window.ionblink) return false;
      try {
        window.ionblink.set(identity);
      } catch {
        /* analytics must never break the store */
      }
      return true;
    };

    if (identify()) return;

    // The script loads after hydration; give it a few seconds to arrive.
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      if (identify() || tries > 40) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [id, email, name]);

  return null;
}
