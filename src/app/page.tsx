import Link from "next/link";
import { BUNDLE, PAID_PRODUCTS, formatMoney, savings } from "@/lib/catalog";
import { FAQ, SITE, TRUST, WHY } from "@/lib/site";
import { ProductCard } from "@/components/product-card";
import { PageMock } from "@/components/page-mock";
import { Newsletter } from "@/components/newsletter";
import { FaqList } from "@/components/faq-list";

const singles = PAID_PRODUCTS.filter((product) => product.kind === "single");

export default function HomePage() {
  return (
    <>
      <section className="wrap grid items-center gap-12 pt-14 pb-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pt-20">
        <div className="rise">
          <p className="eyebrow">{SITE.tagline}</p>
          <h1 className="mt-4 text-[2.6rem] leading-[1.05] sm:text-6xl">
            A calmer week,
            <br />
            printed on one page.
          </h1>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-body">
            Undated printable planners for the week, the day, the house and the money. Download once,
            print forever — no app, no subscription, nothing to ship.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/shop" className="btn btn-primary">
              Shop the studio
            </Link>
            <Link href="/product/reset-checklist" className="btn btn-ghost">
              Try the free checklist
            </Link>
          </div>
          <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
            {TRUST.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-clay" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative rise">
          <div className="overflow-hidden rounded-[1.4rem] border border-sandline bg-cream">
            <img
              src="/images/hero.jpg"
              alt="Quietfold planners printed on cream paper, on a wooden desk"
              className="aspect-[3/4] w-full object-cover"
            />
          </div>
          <div className="absolute -bottom-5 -left-2 w-48 rounded-xl border border-sandline bg-cream/95 p-4 shadow-[0_18px_40px_-24px_rgba(35,32,28,0.5)] backdrop-blur sm:-left-6">
            <p className="text-[10px] uppercase tracking-[0.18em] text-clay">The Collection</p>
            <p className="mt-1 font-display text-lg leading-tight">30 pages, A4 + Letter</p>
            <p className="mt-1 text-xs text-muted">Instant download · {formatMoney(BUNDLE.price)}</p>
          </div>
        </div>
      </section>

      <section className="border-y border-sandline bg-cream">
        <div className="wrap grid gap-8 py-8 sm:grid-cols-3">
          {[
            ["Nothing to ship", "Every product is a PDF — delivered the second you pay."],
            ["Nothing expires", "No year printed anywhere. Start any week of any year."],
            ["Nothing locked in", `${SITE.guaranteeDays}-day money-back, and you keep the files.`],
          ].map(([title, body]) => (
            <div key={title}>
              <p className="text-sm font-semibold text-ink">{title}</p>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">The studio</p>
            <h2 className="mt-3 text-3xl sm:text-4xl">Five planners, one system.</h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted">
            Each one is print-ready and self-contained. Buy the one you need, or take the collection
            and keep the whole week covered.
          </p>
        </div>

        <div className="mt-10 grid gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {singles.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>

        <div className="mt-14 overflow-hidden rounded-2xl bg-ink text-paper">
          <div className="grid gap-8 p-8 sm:p-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#d9b8a8]">
                Bundle · save {Math.round((savings(BUNDLE) / (BUNDLE.compareAt ?? 1)) * 100)}%
              </p>
              <h3 className="mt-3 font-display text-3xl text-paper sm:text-4xl">
                The Complete Quietfold Collection
              </h3>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#cfc6b8]">
                All five planners in one 30-page print-ready book, plus the Reset Checklist as a bonus.
                One download, everything covered — the week, the day, the house and the money.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <Link href={`/product/${BUNDLE.slug}`} className="btn bg-paper text-ink hover:bg-white">
                  Get the collection
                </Link>
                <p className="text-sm text-[#cfc6b8]">
                  <span className="font-display text-xl text-paper">{formatMoney(BUNDLE.price)}</span>
                  <span className="ml-2 text-xs line-through">{formatMoney(BUNDLE.compareAt ?? 0)}</span>
                </p>
              </div>
            </div>
            <div className="mx-auto w-40 sm:w-52">
              <PageMock kind="collection" />
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-sandline bg-cream py-20">
        <div className="wrap">
          <p className="eyebrow">Why paper</p>
          <h2 className="mt-3 max-w-xl text-3xl sm:text-4xl">
            Not another app you have to keep opening.
          </h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-3">
            {WHY.map((item) => (
              <div key={item.title}>
                <h3 className="font-display text-lg">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Inside the pages</p>
            <h2 className="mt-3 text-3xl sm:text-4xl">Designed to be printed, not admired.</h2>
          </div>
          <Link href="/shop" className="text-sm text-clay underline underline-offset-4">
            See all five planners
          </Link>
        </div>

        <div className="mt-10 grid gap-8 sm:grid-cols-3">
          {[
            { kind: "weekly" as const, title: "The weekly spread", body: "Seven days on the left, three priorities on the right. One page per week." },
            { kind: "habit" as const, title: "The habit grid", body: "Twelve habits across thirty-one days. Tick it and close the notebook." },
            { kind: "budget" as const, title: "The monthly budget", body: "Money in, fixed costs, and one box for what is actually left." },
          ].map((item) => (
            <div key={item.title} className="rounded-xl border border-sandline bg-cream p-5">
              <PageMock kind={item.kind} />
              <h3 className="mt-5 font-display text-lg">{item.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap pb-20">
        <div className="grid gap-10 rounded-2xl border border-sandline bg-paper p-8 sm:p-12 lg:grid-cols-[1fr_1fr]">
          <div>
            <p className="eyebrow">How it arrives</p>
            <h2 className="mt-3 text-3xl">Three minutes, start to printed.</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              No account, no password, no waiting for a courier. The files are yours the moment the
              payment clears.
            </p>
            <div className="mt-6 rounded-xl bg-cream p-5">
              <p className="text-sm font-semibold text-ink">Changed your mind?</p>
              <p className="mt-1 text-sm text-muted">
                {SITE.guaranteeDays} days, full refund, and the files stay yours. Just email{" "}
                <a href={`mailto:${SITE.supportEmail}`} className="text-clay underline underline-offset-4">
                  {SITE.supportEmail}
                </a>
                .
              </p>
            </div>
          </div>
          <ol className="space-y-6">
            {[
              ["Choose your planner", "Add it to the bag. Both paper sizes are included in every purchase."],
              ["Pay with card", "Secure checkout. Card details never touch our servers."],
              ["Download and print", "Links appear immediately and arrive by email. Reprint any page, any time."],
            ].map(([title, body], index) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-sandline bg-cream font-display text-sm">
                  {index + 1}
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="wrap pb-20">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="eyebrow">Questions</p>
            <h2 className="mt-3 text-3xl">The practical ones.</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Everything about formats, printing and refunds. Still unsure? Email{" "}
              <a href={`mailto:${SITE.supportEmail}`} className="text-clay underline underline-offset-4">
                {SITE.supportEmail}
              </a>{" "}
              and a person replies.
            </p>
            <Link href="/faq" className="btn btn-ghost mt-6">
              All questions
            </Link>
          </div>
          <FaqList limit={4} />
        </div>
      </section>

      <section className="wrap pb-24">
        <Newsletter />
        <p className="mt-4 text-center text-[11px] text-muted">
          {FAQ.length} answers in the <Link href="/faq" className="underline underline-offset-4">FAQ</Link>.
        </p>
      </section>
    </>
  );
}
