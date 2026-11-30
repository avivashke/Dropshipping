"use client";

import Link from "next/link";
import { useCart } from "./cart";

const nav = [
  { href: "/shop", label: "Shop" },
  { href: "/product/complete-collection", label: "The Collection" },
  { href: "/faq", label: "FAQ" },
];

export function Header() {
  const { count, setOpen } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-sandline/70 bg-paper/85 backdrop-blur-md">
      <div className="border-b border-sandline/50 bg-ink/[0.03]">
        <p className="wrap py-2 text-center text-[11px] tracking-[0.12em] text-muted uppercase">
          Instant download · A4 + US Letter · undated
        </p>
      </div>
      <div className="wrap flex items-center justify-between gap-4 py-4">
        <Link href="/" className="group flex items-baseline gap-2">
          <span className="font-display text-2xl tracking-tight text-ink">Quietfold</span>
          <span className="hidden text-[10px] uppercase tracking-[0.24em] text-muted sm:inline">
            printable studio
          </span>
        </Link>

        <nav className="hidden items-center gap-7 sm:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm text-body transition-colors hover:text-clay"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/product/reset-checklist" className="hidden text-xs text-muted underline decoration-sandline underline-offset-4 hover:text-clay md:inline">
            Free checklist
          </Link>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="btn btn-ghost !px-4 !py-2.5 text-xs"
            aria-label={`Open bag, ${count} item${count === 1 ? "" : "s"}`}
          >
            Bag
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-[11px] font-semibold text-paper">
              {count}
            </span>
          </button>
        </div>
      </div>
      <nav className="wrap flex gap-5 border-t border-sandline/50 py-2 text-xs text-muted sm:hidden">
        {nav.map((item) => (
          <Link key={item.href} href={item.href} className="hover:text-clay">
            {item.label}
          </Link>
        ))}
        <Link href="/product/reset-checklist" className="ml-auto text-clay">
          Free
        </Link>
      </nav>
    </header>
  );
}
