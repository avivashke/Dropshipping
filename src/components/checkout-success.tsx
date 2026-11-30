"use client";

import { useEffect, useRef } from "react";
import { useCart } from "./cart";
import { track } from "@/lib/track";

export function CheckoutSuccess({ total }: { total: number }) {
  const { clear } = useCart();
  const fired = useRef(false);

  useEffect(() => {
    clear();
    if (fired.current) return;
    fired.current = true;
    track("purchase", { value: total, currency: "USD" });
  }, [clear, total]);

  return null;
}
