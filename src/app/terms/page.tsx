import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal";
import { BUSINESS, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "Quietfold digital planner licence, pricing, VAT disclosure, and Israeli Consumer Protection terms.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use · תנאי שימוש" updated="04 December 2026">
      <section>
        <h2>1. Seller Identity</h2>
        <p>
          {BUSINESS.legalName} ({BUSINESS.address}) operates {SITE.name}. Support &amp; legal inquiries:{" "}
          <a href="mailto:avivashke95@gmail.com">avivashke95@gmail.com</a>.
        </p>
      </section>

      <section>
        <h2>2. Digital Products &amp; Personal Licence</h2>
        <p>
          Every item is an undated digital PDF delivered electronically (A4 and US Letter). Purchases grant a personal,
          non-transferable printing licence — no resale, public redistribution, or commercial repackaging.
        </p>
      </section>

      <section>
        <h2>3. Prices, Currency &amp; VAT Disclosure</h2>
        <p>
          Prices are displayed in US dollars. Final totals—including ILS conversion equivalent and applicable VAT (18% in
          Israel where required) or local tax—are presented transparently at checkout prior to payment authorization.
        </p>
      </section>

      <section>
        <h2>4. Cancellation, 4-Month Protected Window &amp; Digital Content</h2>
        <p>
          Under Israeli Consumer Protection Law §§14ג–14ה and §14ג1 (4-month window for seniors 65+, persons with disabilities,
          and new immigrants), and subject to explicit acknowledgment of immediate digital PDF delivery at checkout (Reg. 6(a)(8)),
          you retain statutory protections plus our full {SITE.guaranteeDays}-day money-back guarantee. You may submit an
          online cancellation notice anytime via our <Link href="/cancel">Cancel Order (§14ט)</Link> page.
        </p>
      </section>
    </LegalPage>
  );
}
