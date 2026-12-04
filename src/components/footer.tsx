import Link from "next/link";
import { SITE } from "@/lib/site";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 border-t border-sandline bg-cream">
      <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <p className="font-display text-2xl text-ink">{SITE.name}</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
            {SITE.description}
          </p>
          <p className="mt-5 text-xs text-muted">
            Personal-use licence · not for resale or redistribution.
          </p>
        </div>

        <div>
          <p className="eyebrow">Shop</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/shop" className="text-body hover:text-clay">All planners</Link></li>
            <li><Link href="/product/complete-collection" className="text-body hover:text-clay">Complete Collection</Link></li>
            <li><Link href="/product/reset-checklist" className="text-body hover:text-clay">Free checklist</Link></li>
            <li><Link href="/faq" className="text-body hover:text-clay">Questions</Link></li>
          </ul>
        </div>

        <div>
          <p className="eyebrow">Small print &amp; Legal (IL)</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/terms" className="text-body hover:text-clay">Terms of use</Link></li>
            <li><Link href="/privacy" className="text-body hover:text-clay">Privacy (Amendment 13)</Link></li>
            <li><Link href="/refunds" className="text-body hover:text-clay">Refunds &amp; 4-Month Rule</Link></li>
            <li><Link href="/accessibility" className="text-body hover:text-clay">Accessibility (IS 5568)</Link></li>
            <li>
              <Link href="/cancel" className="font-semibold text-clay underline underline-offset-4 hover:text-ink">
                ביטול עסקה / Cancel Order (§14ט)
              </Link>
            </li>
            <li>
              <a href="mailto:avivashke95@gmail.com" className="text-body hover:text-clay">
                avivashke95@gmail.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-sandline">
        <div className="wrap flex flex-col gap-2 py-5 text-[11px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {SITE.name} · אביב אשכנזי (Aviv Ashkenazi). Digital PDF studio — nothing physical is shipped.</p>
          <p>Prices shown in USD; final total incl. ILS equivalent &amp; applicable VAT (18% where applicable) shown at checkout.</p>
        </div>
      </div>
    </footer>
  );
}
