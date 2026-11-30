import type { MetadataRoute } from "next";
import { PRODUCTS } from "@/lib/catalog";
import { siteUrl } from "@/lib/integrations";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const now = new Date();

  const pages = ["", "/shop", "/faq", "/terms", "/privacy", "/refunds"].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: path === "" ? 1 : 0.6,
  }));

  const products = PRODUCTS.map((product) => ({
    url: `${base}/product/${product.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: product.kind === "bundle" ? 0.9 : 0.8,
  }));

  return [...pages, ...products];
}
