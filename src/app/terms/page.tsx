import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";
import { BUSINESS, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The terms that apply to Quietfold digital planners, licences and downloads.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="30 November 2026">
      <section>
        <h2>1. Who you are buying from</h2>
        <p>
          {SITE.name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) sells digital printable files through this
          website. Our business details are listed at the end of this page. By placing an order you
          agree to these terms.
        </p>
      </section>

      <section>
        <h2>2. What you are buying</h2>
        <p>
          Every product is a digital file (PDF) delivered electronically. Nothing physical is shipped.
          Each product page states the number of pages and the formats included; every paid product
          ships in both A4 and US Letter, undated.
        </p>
      </section>

      <section>
        <h2>3. Licence</h2>
        <p>
          When you buy a file you receive a personal, non-transferable licence to use it. You may print
          it as many times as you like for your own personal use, on your own printer or at a print
          shop, and you may use it on your own devices.
        </p>
        <p>You may not:</p>
        <ul>
          <li>resell, sublicense, rent, lend or give away the files or printed copies;</li>
          <li>share the files publicly, including on file-sharing sites, marketplaces or social media;</li>
          <li>use the files or derived layouts commercially, or include them in a product you sell;</li>
          <li>claim authorship of the designs or remove notices from the files.</li>
        </ul>
      </section>

      <section>
        <h2>4. Prices, currency and tax</h2>
        <p>
          Prices are shown in US dollars. Payment is collected by our payment provider at checkout.
          Where sales tax, VAT or similar applies at your billing address, the provider calculates and
          collects it and shows the total before you pay. Your bank may apply its own conversion or
          foreign-transaction fees.
        </p>
      </section>

      <section>
        <h2>5. Delivery</h2>
        <p>
          Download links appear on the confirmation page as soon as the payment is confirmed, and are
          also sent to the email address you enter at checkout. Signed links remain valid for seven
          days. If a link expires, email us and we will send a new one at no cost. Delivery is not
          conditional on opening a marketing email.
        </p>
      </section>

      <section>
        <h2>6. Refunds</h2>
        <p>
          We offer a {SITE.guaranteeDays}-day money-back guarantee, described in full on the{" "}
          <a href="/refunds">refund policy</a> page. Where a statutory right of withdrawal applies to
          digital content, you agree that supply begins immediately on download and acknowledge that
          the right of withdrawal is lost once the download has started — the guarantee above is given
          in addition to, not instead of, your statutory rights.
        </p>
      </section>

      <section>
        <h2>7. Printing and compatibility</h2>
        <p>
          The files are standard PDFs and open in any current PDF reader. Print results depend on your
          printer, paper and settings. Pages are designed to print at 100% scale; a small unprintable
          margin is intentional and needed by most home printers.
        </p>
      </section>

      <section>
        <h2>8. No professional advice</h2>
        <p>
          Our products are planning templates. They are not legal, tax, medical, employment or
          financial advice. Figures you write in them are yours; decisions made from them are yours.
          For anything with real consequences, speak to a qualified professional in your country.
        </p>
      </section>

      <section>
        <h2>9. Liability</h2>
        <p>
          To the extent permitted by law, our total liability arising from an order is limited to the
          amount you paid for it. We are not liable for indirect or consequential losses, including
          lost profits or lost data. Nothing in these terms limits liability that cannot lawfully be
          limited, including for death or personal injury caused by negligence, or your statutory
          consumer rights.
        </p>
      </section>

      <section>
        <h2>10. Changes</h2>
        <p>
          We may add, change or retire products, and may update these terms. The terms that applied
          when you bought a file continue to apply to that purchase.
        </p>
      </section>

      <section>
        <h2>11. Governing law and contact</h2>
        <p>
          These terms are governed by the laws of {BUSINESS.country}, without affecting consumer
          protections you have where you live. Questions, or a dispute? Email{" "}
          <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a> first — most things are
          resolved in one reply.
        </p>
      </section>

      <section className="rounded-xl border border-sandline bg-cream p-5 text-sm">
        <h2 className="!mt-0">Seller details</h2>
        <p className="mt-2">
          {BUSINESS.legalName}
          {BUSINESS.address ? ` · ${BUSINESS.address}` : ""} · {BUSINESS.country}
          {BUSINESS.vat ? ` · VAT/ID ${BUSINESS.vat}` : ""} ·{" "}
          <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>
        </p>
      </section>
    </LegalPage>
  );
}
