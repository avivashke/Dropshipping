import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/faq-list";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Questions",
  description:
    "How Quietfold digital planners are delivered, printed, licensed and refunded — plus the formats included.",
};

export default function FaqPage() {
  return (
    <section className="wrap max-w-3xl pt-14 pb-24">
      <p className="eyebrow">Questions</p>
      <h1 className="mt-4 text-4xl sm:text-5xl">Everything practical.</h1>
      <p className="mt-5 text-[15px] leading-relaxed text-body">
        Quietfold sells digital files, not objects. Here is exactly what that means for you before and
        after you buy.
      </p>

      <div className="mt-10">
        <FaqList />
      </div>

      <div className="card mt-10 p-7">
        <h2 className="font-display text-xl">Still stuck?</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Email <a href={`mailto:${SITE.supportEmail}`} className="text-clay underline underline-offset-4">{SITE.supportEmail}</a>{" "}
          with your order reference and a person will reply — usually the same day. Lost your download
          link? We resend it for free.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/shop" className="btn btn-primary">Shop the studio</Link>
          <Link href="/refunds" className="btn btn-ghost">Refund policy</Link>
        </div>
      </div>
    </section>
  );
}
