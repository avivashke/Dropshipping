"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { CONSENT_STORAGE_KEY, hasAnalyticsConsent } from "@/components/compliance/CookieConsentBanner";

const SAFE_GA = /^(G|AW|GT)-[A-Z0-9]{4,20}$/i;
const SAFE_PIXEL = /^\d{6,20}$/;
const SAFE_PH_KEY = /^phc_[A-Za-z0-9_-]{10,80}$/;
const SAFE_PH_HOST = /^https:\/\/[A-Za-z0-9.-]+$/;

/** Renders analytics tags strictly with validated IDs and explicit user consent (Israel Amendment 13). */
export function Analytics({
  ga,
  metaPixel,
  posthogKey,
  posthogHost,
}: {
  ga: string;
  metaPixel: string;
  posthogKey: string;
  posthogHost: string;
}) {
  const [consented, setConsented] = useState(false);

  useEffect(() => {
    setConsented(hasAnalyticsConsent());
    const sync = () => setConsented(hasAnalyticsConsent());
    const onStorage = (e: StorageEvent) => {
      if (e.key === CONSENT_STORAGE_KEY) sync();
    };
    window.addEventListener("quietfold:consent-changed", sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("quietfold:consent-changed", sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  if (!consented) return null;

  const validGa = SAFE_GA.test(ga) ? ga : "";
  const validPixel = SAFE_PIXEL.test(metaPixel) ? metaPixel : "";
  const validPhKey = SAFE_PH_KEY.test(posthogKey) ? posthogKey : "";
  const validPhHost = SAFE_PH_HOST.test(posthogHost) ? posthogHost : "https://us.i.posthog.com";

  return (
    <>
      {validGa ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(validGa)}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(validGa)});`}
          </Script>
        </>
      ) : null}

      {validPixel ? (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(validPixel)});fbq('track','PageView');`}
        </Script>
      ) : null}

      {validPhKey ? (
        <Script id="posthog" strategy="afterInteractive">
          {`!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.async=!0,p.src=s.api_host+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures getActiveMatchingSurveys getSurveys onSessionId".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);posthog.init(${JSON.stringify(validPhKey)},{api_host:${JSON.stringify(validPhHost)}});`}
        </Script>
      ) : null}
    </>
  );
}
