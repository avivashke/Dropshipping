import Link from "next/link";
import { formatMoney, type Product } from "@/lib/catalog";
import { AddToCart } from "./add-to-cart";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="group flex flex-col">
      <Link
        href={`/product/${product.slug}`}
        className="relative block overflow-hidden rounded-xl border border-sandline bg-cream"
      >
        <img
          src={product.image}
          alt={product.name}
          className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {product.badge ? (
          <span className="absolute left-3 top-3 rounded-full bg-ink px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-paper">
            {product.badge}
          </span>
        ) : null}
        <span className="absolute right-3 top-3 rounded-full bg-cream/90 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-muted">
          {product.pageCount} pages
        </span>
      </Link>

      <div className="mt-4 flex flex-1 flex-col">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-display text-lg leading-snug">
            <Link href={`/product/${product.slug}`} className="hover:text-clay">
              {product.name}
            </Link>
          </h3>
          <p className="shrink-0 text-sm text-ink">
            {formatMoney(product.price)}
            {product.compareAt ? (
              <span className="ml-1.5 text-xs text-muted line-through">{formatMoney(product.compareAt)}</span>
            ) : null}
          </p>
        </div>
        <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">{product.tagline}</p>
        <div className="mt-4 flex items-center gap-3">
          <AddToCart slug={product.slug} className="btn btn-ghost !px-4 !py-2 text-xs" />
          <Link href={`/product/${product.slug}`} className="text-xs text-muted underline underline-offset-4 hover:text-clay">
            What&apos;s inside
          </Link>
        </div>
      </div>
    </article>
  );
}
