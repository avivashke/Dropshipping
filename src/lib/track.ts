export type TrackParams = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    posthog?: { capture: (event: string, props?: Record<string, unknown>) => void };
  }
}

/** Sends a conversion event to whichever tags are configured. Safe to call anywhere. */
export function track(event: string, params: TrackParams = {}) {
  if (typeof window === "undefined") return;
  try {
    window.gtag?.("event", event, params);
    if (event === "begin_checkout") {
      window.fbq?.("track", "InitiateCheckout", {
        value: Number(params.value ?? 0) / 100,
        currency: "USD",
      });
    }
    if (event === "purchase") {
      window.fbq?.("track", "Purchase", {
        value: Number(params.value ?? 0) / 100,
        currency: "USD",
      });
    }
    window.posthog?.capture(event, params);
  } catch {
    /* analytics must never break the store */
  }
}
