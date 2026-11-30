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
          <p className="eyebrow">Small print</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/terms" className="text-body hover:text-clay">Terms of use</Link></li>
            <li><Link href="/privacy" className="text-body hover:text-clay">Privacy</Link></li>
            <li><Link href="/refunds" className="text-body hover:text-clay">Refunds</Link></li>
            <li>
              <a href={`mailto:${SITE.supportEmail}`} className="text-body hover:text-clay">
                {SITE.supportEmail}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-sandline">
        <div className="wrap flex flex-col gap-2 py-5 text-[11px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {SITE.name}. Files are delivered instantly; there is nothing to ship.</p>
          <p>Payments are processed securely by our payment provider.</p>
        </div>
      </div>
    </footer>
  );
}
