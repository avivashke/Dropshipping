"use client";

import { useState } from "react";
import { useCart } from "./cart";
import { track } from "@/lib/track";

export function AddToCart({
  slug,
  label = "Add to bag",
  className = "btn btn-primary",
}: {
  slug: string;
  label?: string;
  className?: string;
}) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  return (
    <button
      type="button"
      className={className}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        add(slug);
        track("add_to_cart", { item: slug });
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1600);
      }}
    >
      {added ? "Added ✓" : label}
    </button>
  );
}
