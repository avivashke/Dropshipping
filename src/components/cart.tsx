"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { cartTotals, getProduct, type CartLine } from "@/lib/catalog";

const STORAGE_KEY = "quietfold.cart.v1";

type CartContext = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  saving: number;
  open: boolean;
  setOpen: (open: boolean) => void;
  add: (slug: string, qty?: number) => void;
  remove: (slug: string) => void;
  setQty: (slug: string, qty: number) => void;
  clear: () => void;
};

const Ctx = createContext<CartContext | null>(null);

function readStored(): CartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartLine[];
    return parsed.filter((line) => getProduct(line.slug) && line.qty > 0);
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setLines(readStored());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines, hydrated]);

  const add = useCallback((slug: string, qty = 1) => {
    if (!getProduct(slug)) return;
    setLines((current) => {
      const existing = current.find((line) => line.slug === slug);
      if (existing) {
        return current.map((line) =>
          line.slug === slug ? { ...line, qty: Math.min(5, line.qty + qty) } : line,
        );
      }
      return [...current, { slug, qty }];
    });
    setOpen(true);
  }, []);

  const remove = useCallback((slug: string) => {
    setLines((current) => current.filter((line) => line.slug !== slug));
  }, []);

  const setQty = useCallback((slug: string, qty: number) => {
    setLines((current) =>
      qty <= 0
        ? current.filter((line) => line.slug !== slug)
        : current.map((line) => (line.slug === slug ? { ...line, qty: Math.min(5, qty) } : line)),
    );
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const totals = useMemo(() => cartTotals(lines), [lines]);

  const value = useMemo<CartContext>(
    () => ({
      lines,
      count: totals.items.reduce((sum, item) => sum + item.qty, 0),
      subtotal: totals.subtotal,
      saving: totals.saving,
      open,
      setOpen,
      add,
      remove,
      setQty,
      clear,
    }),
    [lines, totals, open, add, remove, setQty, clear],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart(): CartContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
