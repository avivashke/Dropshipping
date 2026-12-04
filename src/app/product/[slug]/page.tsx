import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  PAID_PRODUCTS,
  PRODUCTS,
  formatMoney,
  getProduct,
  savings,
} from "@/lib/catalog";
import { AddToCart } from "@/components/add-to-cart";
import { PageMock } from "@/components/page-mock";
import { ProductCard } from "@/components/product-card";
import { FaqList } from "@/components/faq-list";
import { SITE } from "@/lib/site";
import { siteUrl } from "@/lib/integrations";

export function generateStaticParams() {
  return PRODUCTS.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return { title: "Not found" };
  return {
    title: product.name,
    description: product.summary,
    openGraph: {
      title: product.name,
      description: product.summary,
      images: [{ url: product.image }],
    },
    alternates: { canonical: `/product/${product.slug}` },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  const isFree = product.kind === "free";
  const related = PAID_PRODUCTS.filter((item) => item.slug !== product.slug).slice(0, 3);
  const bundle = PAID_PRODUCTS.find((item) => item.kind === "bundle")!;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.summary,
    image: `${siteUrl()}${product.image}`,
    brand: { "@type": "Brand", name: SITE.name },
    offers: {
      "@type": "Offer",
      price: (product.price / 100).toFixed(2),
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url: `${siteUrl()}/product/${product.slug}`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <div className="wrap pt-8">
        <nav className="text-xs text-muted">
          <Link href="/" className="hover:text-clay">Home</Link>
          <span className="mx-2">/</span>
          <Link href="/shop" className="hover:text-clay">Shop</Link>
          <span className="mx-2">/</span>
          <span className="text-body">{product.name}</span>
        </nav>
      </div>

      <section className="wrap grid gap-12 pt-8 pb-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div>
          <div className="overflow-hidden rounded-2xl border border-sandline bg-cream">
            <img src={product.image} alt={product.name} className="aspect-[4/3] w-full object-cover" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-sandline bg-cream p-3">
              <PageMock kind={product.mock} />
            </div>
            <div className="rounded-xl border border-sandline bg-cream p-3 pt-6">
              <PageMock kind={product.kind === "bundle" ? "budget" : "habit"} />
            </div>
          </div>
          <p className="mt-3 text-[11px] text-muted">
            Illustrations of the layouts inside. The download is a print-ready PDF.
          </p>
        </div>

        <div>
          {product.badge ? (
            <span className="inline-flex rounded-full bg-ink px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-paper">
              {product.badge}
            </span>
          ) : null}
          <h1 className="mt-4 text-3xl leading-tight sm:text-4xl">{product.name}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-body">{product.summary}</p>

          <div className="mt-6 flex items-end gap-3">
            <p className="font-display text-3xl text-ink">{formatMoney(product.price)}</p>
            {product.compareAt ? (
              <>
                <p className="pb-1 text-sm text-muted line-through">{formatMoney(product.compareAt)}</p>
                <p className="pb-1 text-xs text-sage">
                  save {formatMoney(savings(product))}
                </p>
              </>
            ) : null}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {isFree ? (
              <Link href="#free" className="btn btn-primary">
                Get the free PDF
              </Link>
            ) : (
              <AddToCart slug={product.slug} label="Add to bag" className="btn btn-primary" />
            )}
            <Link href="/faq" className="btn btn-ghost">
              How delivery works
            </Link>
          </div>

          <ul className="mt-8 space-y-2 border-t border-sandline pt-6 text-sm text-body">
            <li className="flex justify-between gap-4">
              <span className="text-muted">Format</span>
              <span>PDF, A4 + US Letter</span>
            </li>
            <li className="flex justify-between gap-4">
              <span className="text-muted">Pages</span>
              <span>{product.pageCount} pages, undated</span>
            </li>
            <li className="flex justify-between gap-4">
              <span className="text-muted">Delivery</span>
              <span>{isFree ? "Instant, no email wall" : "Instant download + email"}</span>
            </li>
            <li className="flex justify-between gap-4">
              <span className="text-muted">Licence</span>
              <span>Personal use, print forever</span>
            </li>
            <li className="flex justify-between gap-4">
              <span className="text-muted">Refunds</span>
              <span>{SITE.guaranteeDays} days, no questions</span>
            </li>
          </ul>

          <div className="mt-6 rounded-xl bg-cream p-5">
            <p className="text-xs uppercase tracking-[0.16em] text-muted">Good for</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {product.goodFor.map((tag) => (
                <span key={tag} className="rounded-full border border-sandline px-3 py-1 text-xs text-body">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-sandline bg-cream py-16">
        <div className="wrap grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="eyebrow">What you get</p>
            <h2 className="mt-3 text-2xl sm:text-3xl">Everything included</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              One PDF, no app, no expiry. Print a page whenever you need it — or import it into any
              tablet annotation app.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {product.includes.map((item) => (
              <li key={item} className="flex gap-3 text-sm text-body">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-clay" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {isFree ? (
        <section id="free" className="wrap py-16">
          <div className="card p-8 sm:p-10">
            <p className="eyebrow">Free download</p>
            <h2 className="mt-3 font-display text-2xl">Take it now — no email required.</h2>
            <p className="mt-2 max-w-lg text-sm text-muted">
              The link below generates a fresh signed PDF for you. It stays valid for seven days; print
              as many copies as you like.
            </p>
            <a href={`/api/download?free=1`} className="btn btn-primary mt-6">
              Download The Reset Checklist
            </a>
          </div>
        </section>
      ) : null}

      {product.kind !== "bundle" ? (
        <section className="wrap py-16">
          <div className="flex flex-col gap-5 rounded-2xl bg-ink p-8 text-paper sm:flex-row sm:items-center sm:justify-between sm:p-10">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#d9b8a8]">Better together</p>
              <p className="mt-2 font-display text-2xl text-paper">
                All five planners for {formatMoney(bundle.price)}
              </p>
              <p className="mt-1 text-sm text-[#cfc6b8]">
                The Complete Collection — 30 pages, plus the bonus checklist.
              </p>
            </div>
            <Link href={`/product/${bundle.slug}`} className="btn bg-paper text-ink hover:bg-white">
              See the collection
            </Link>
          </div>
        </section>
      ) : null}

      <section className="wrap pb-16">
        <h2 className="text-2xl">More from the studio</h2>
        <div className="mt-8 grid gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((item) => (
            <ProductCard key={item.slug} product={item} />
          ))}
        </div>
      </section>

      <section className="wrap pb-24">
        <h2 className="text-2xl">Before you buy</h2>
        <div className="mt-6">
          <FaqList limit={4} />
        </div>
      </section>
    </>
  );
}
