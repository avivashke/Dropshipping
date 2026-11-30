import type { Metadata } from "next";
import Link from "next/link";
import { BUNDLE, PAID_PRODUCTS, formatMoney } from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";
import { TRUST } from "@/lib/site";

export const metadata: Metadata = {
  title: "Shop all planners",
  description:
    "Five undated printable planners: weekly, daily, habits, home systems and budgeting. A4 + US Letter, instant download.",
};

export default function ShopPage() {
  return (
    <>
      <section className="wrap pt-14 pb-10">
        <p className="eyebrow">The studio</p>
        <h1 className="mt-4 max-w-2xl text-4xl sm:text-5xl">Print the part of your week you keep losing.</h1>
        <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-body">
          Every planner is undated, print-ready, and yours forever. Choose one, or take the collection
          and start with the whole system.
        </p>
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
          {TRUST.map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-clay" />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap pb-16">
        <div className="grid gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {PAID_PRODUCTS.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </section>

      <section className="wrap pb-20">
        <div className="flex flex-col gap-6 rounded-2xl border border-sandline bg-cream p-8 sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <p className="eyebrow">Best value</p>
            <h2 className="mt-2 font-display text-2xl">Take all five, save more than a third.</h2>
            <p className="mt-2 max-w-md text-sm text-muted">
              {formatMoney(BUNDLE.price)} for 30 pages across the week, the day, the habits, the house
              and the money — plus the Reset Checklist.
            </p>
          </div>
          <Link href={`/product/${BUNDLE.slug}`} className="btn btn-primary shrink-0">
            See the collection
          </Link>
        </div>
      </section>
    </>
  );
}
