import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";
import { BUSINESS, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Quietfold collects, why, and how to have it deleted.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="30 November 2026">
      <section>
        <h2>The short version</h2>
        <p>
          There is no account and no password. We receive the email address you enter at checkout so
          we can send your files and receipt. Card details go straight to our payment provider and
          never reach our servers. You can ask us to delete your data at any time.
        </p>
      </section>

      <section>
        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Checkout data:</strong> email address, the items purchased, amount and currency,
            and the order reference created by our payment provider.
          </li>
          <li>
            <strong>Support messages:</strong> anything you send us by email, kept so we can help and
            so we do not ask the same question twice.
          </li>
          <li>
            <strong>Newsletter:</strong> your email address, only if you submit the free-checklist form
            or otherwise sign up. Every email has an unsubscribe link.
          </li>
          <li>
            <strong>Technical data:</strong> if analytics is enabled, aggregated page views, device and
            referrer information, and privacy-limited identifiers set by those tags.
          </li>
        </ul>
      </section>

      <section>
        <h2>Payments</h2>
        <p>
          Checkout is handled by a payment provider acting as our payment processor (or, where
          indicated at checkout, as merchant of record). Your card number is entered on their secured
          page or in their hosted checkout; we only ever see the result — paid or not — and the email
          needed to deliver your files.
        </p>
      </section>

      <section>
        <h2>Why we use it</h2>
        <ul>
          <li>to deliver the files you bought and to provide the receipt;</li>
          <li>to answer support requests and handle refunds;</li>
          <li>to send the newsletter you asked for (and nothing else);</li>
          <li>to understand which pages and channels bring visitors, so we can improve the store;</li>
          <li>to meet accounting and tax obligations that apply to the sale.</li>
        </ul>
        <p>
          We do not sell personal data, and we do not run advertising profiles of individual customers.
        </p>
      </section>

      <section>
        <h2>Cookies and local storage</h2>
        <p>
          The store keeps your bag in your browser&rsquo;s local storage so it survives a page reload.
          The payment provider sets cookies needed to process the payment securely. If analytics or ad
          measurement tags are enabled, they may set their own cookies; you can block them in your
          browser without losing the ability to buy.
        </p>
      </section>

      <section>
        <h2>Who else sees it</h2>
        <p>
          Only the processors that make the store work: the payment provider, the email delivery
          service, the hosting provider, and — if enabled — the analytics service. Each receives only
          what it needs for its task.
        </p>
      </section>

      <section>
        <h2>How long we keep it</h2>
        <p>
          Order records are kept as long as accounting rules require. Newsletter addresses are kept
          until you unsubscribe. Support emails are deleted when they are no longer useful.
        </p>
      </section>

      <section>
        <h2>Your rights</h2>
        <p>
          Depending on where you live, you may ask for a copy of your data, correction, deletion, or
          an export, and you may object to a particular use. Email{" "}
          <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a> and we will act within the
          period the law allows — usually a month. If you are in the EU or UK you also have the right
          to complain to your local data protection authority.
        </p>
      </section>

      <section>
        <h2>Children</h2>
        <p>
          The store is intended for adults. We do not knowingly collect data from children under 16;
          if you believe a child has sent us an email address, contact us and we will delete it.
        </p>
      </section>

      <section className="rounded-xl border border-sandline bg-cream p-5 text-sm">
        <h2 className="!mt-0">Controller</h2>
        <p className="mt-2">
          {BUSINESS.legalName}
          {BUSINESS.address ? ` · ${BUSINESS.address}` : ""} · {BUSINESS.country} ·{" "}
          <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>
        </p>
      </section>
    </LegalPage>
  );
}
