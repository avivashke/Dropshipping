import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";
import { BUSINESS, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Quietfold collects, why, Amendment 13 compliance, and how to delete your data.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy · מדיניות פרטיות (תיקון 13)" updated="04 December 2026">
      <section>
        <h2>Controller &amp; Contact (בעל השליטה במאגר)</h2>
        <p>
          <strong>{BUSINESS.legalName}</strong> · Controller: אביב אשכנזי (Aviv Ashkenazi) ·{" "}
          <a href="mailto:avivashke95@gmail.com">avivashke95@gmail.com</a> (also reachable via{" "}
          <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>).
        </p>
      </section>

      <section>
        <h2>Notice Under §11 (Protection of Privacy Law, Amendment 13 — 2025)</h2>
        <ul>
          <li>
            <strong>What we collect:</strong> Your checkout email &amp; order metadata from the payment provider, support
            correspondence, and—only if you opt in under §30a—your newsletter email address.
          </li>
          <li>
            <strong>Voluntary nature:</strong> Providing an email is voluntary; it is required only to deliver your purchased
            PDF download link, receipt, or free reset checklist.
          </li>
          <li>
            <strong>Third-party analytics consent:</strong> GA4, Meta Pixel, PostHog, and IonBlink tags remain disabled until
            you actively grant consent via the privacy banner.
          </li>
          <li>
            <strong>Data rights (§§13–14):</strong> Email{" "}
            <a href="mailto:avivashke95@gmail.com">avivashke95@gmail.com</a> at any time to access, correct, export, or erase
            your records.
          </li>
        </ul>
      </section>

      <section>
        <h2>Cookies &amp; Local Storage</h2>
        <p>
          Your shopping bag and accessibility preferences stay locally in browser storage. Essential payment provider cookies
          securely complete checkout. Analytics tags run strictly opt-in.
        </p>
      </section>
    </LegalPage>
  );
}
