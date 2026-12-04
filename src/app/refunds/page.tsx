import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Refunds",
  description: `${SITE.guaranteeDays}-day guarantee and Israeli Consumer Protection Law cancellation rules.`,
};

export default function RefundsPage() {
  return (
    <LegalPage title="Refunds & Cancellation · מדיניות החזרים וביטולים" updated="04 December 2026">
      <section>
        <h2>30-Day Money-Back Guarantee</h2>
        <p>
          Email <a href="mailto:avivashke95@gmail.com">avivashke95@gmail.com</a> (or{" "}
          <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>) within {SITE.guaranteeDays} days of purchase with
          your order reference (<em>qf_…</em> or <em>cs_…</em>), or use our <Link href="/cancel">online cancellation page</Link>,
          and we will refund you in full without requiring file deletion.
        </p>
      </section>

      <section>
        <h2>Israeli Consumer Protection Law (§§14ג–14ט &amp; 14ג1)</h2>
        <p>
          Transactions may be cancelled within 14 days (or within 4 months for seniors 65+, persons with disabilities, and new
          immigrants under §14ג1). Although digital PDF downloads begin immediately upon checkout confirmation (Reg. 6(a)(8)),
          Quietfold honors a full {SITE.guaranteeDays}-day goodwill refund and handles defective files with zero time limit.
        </p>
      </section>
    </LegalPage>
  );
}
