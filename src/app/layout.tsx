import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/cart";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CartDrawer } from "@/components/cart-drawer";
import { Analytics } from "@/components/analytics";
import { IonBlinkScript } from "@/components/ionblink";
import { AccessibilityWidget } from "@/components/compliance/AccessibilityWidget";
import { CookieConsentBanner } from "@/components/compliance/CookieConsentBanner";
import { I18nProvider } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { analyticsConfig, siteUrl } from "@/lib/integrations";

const display = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-fraunces",
  display: "swap",
});

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: `${SITE.name} — ${SITE.tagline}`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  openGraph: {
    title: `${SITE.name} — ${SITE.tagline}`,
    description: SITE.description,
    url: siteUrl(),
    siteName: SITE.name,
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const analytics = analyticsConfig();

  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        <I18nProvider>
          <a href="#main-content" className="skip-link">
            Skip to main content / דלג לתוכן
          </a>
          <CartProvider>
            <div className="flex min-h-screen flex-col">
              <Header />
              <main id="main-content" tabIndex={-1} className="flex-1">{children}</main>
              <Footer />
            </div>
            <CartDrawer />
            <AccessibilityWidget />
            <CookieConsentBanner />
          </CartProvider>
        </I18nProvider>
        <Analytics
          ga={analytics.ga}
          metaPixel={analytics.metaPixel}
          posthogKey={analytics.posthogKey}
          posthogHost={analytics.posthogHost}
        />
        <IonBlinkScript siteKey={analytics.ionblink} />
      </body>
    </html>
  );
}
