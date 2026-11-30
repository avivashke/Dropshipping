import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Refunds",
  description: `The ${30}-day money-back guarantee on Quietfold digital planners, and how to claim it.`,
};

export default function RefundsPage() {
  return (
    <LegalPage title="Refunds" updated="30 November 2026">
      <section>
        <h2>The guarantee</h2>
        <p>
          If a Quietfold planner is not what you expected, email{" "}
          <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a> within{" "}
          {SITE.guaranteeDays} days of purchase and we refund the full amount. No questions, no forms,
          and nothing to send back — there is nothing physical to return.
        </p>
        <p>
          You do not have to delete the files, and we will not ask you to. The refund is simply the end
          of the arrangement.
        </p>
      </section>

      <section>
        <h2>How to ask</h2>
        <p>
          Send one email with your order reference (it looks like <em>qf_…</em> or starts with{" "}
          <em>cs_</em>, and it is on your receipt) and the email address you used. We reply within one
          working day and the payment provider returns the money to the original payment method. Card
          refunds usually appear in three to five working days.
        </p>
      </section>

      <section>
        <h2>Digital content and the right of withdrawal</h2>
        <p>
          In the EU and UK, digital content supplied immediately is exempt from the 14-day right of
          withdrawal once the download has started, provided the buyer gave express consent and
          acknowledged losing that right — which is what happens at checkout. Our{" "}
          {SITE.guaranteeDays}-day guarantee deliberately gives you longer than the law requires and
          applies worldwide.
        </p>
      </section>

      <section>
        <h2>Broken or wrong file</h2>
        <p>
          If a file will not open, prints badly or is not the product you ordered, email us and we will
          send a corrected copy the same day. If we cannot fix it, you get a refund — no time limit on
          that, because a broken file is our mistake.
        </p>
      </section>

      <section>
        <h2>Before you open a chargeback</h2>
        <p>
          A chargeback costs a small store more than the refund does. A single email gets the same
          result faster, for both of us. If something feels off, write to{" "}
          <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a> first.
        </p>
      </section>
    </LegalPage>
  );
}
