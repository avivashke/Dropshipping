import { NextResponse } from "next/server";
import { readDownload } from "@/lib/token";
import { buildPdf, fileNameFor } from "@/lib/pdf/build";
import { getProduct, type Product } from "@/lib/catalog";
import { enforceRateLimit } from "@/lib/security";
import type { SizeKey } from "@/lib/pdf/sheet";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!enforceRateLimit(request, "download", 20, 60_000)) {
    return new NextResponse("Too many download requests. Please wait a minute.", { status: 429 });
  }
  const url = new URL(request.url);
  const size: SizeKey = url.searchParams.get("size") === "letter" ? "letter" : "a4";

  // The free checklist is rate-limited and cacheable to mitigate PDF generation DoS.
  const freeSlug = url.searchParams.get("free");
  if (freeSlug) {
    const free = getProduct("reset-checklist");
    if (!free) return new NextResponse("Not found", { status: 404 });
    const bytes = await buildPdf([free], size);
    return pdfResponse(bytes, fileNameFor([free], size), true);
  }

  const payload = await readDownload(url.searchParams.get("t"));
  if (!payload) {
    return new NextResponse(
      "This download link has expired or is invalid. Reply to your receipt email and we will send a fresh one.",
      { status: 410, headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  }

  const products = payload.s
    .map((slug) => getProduct(slug))
    .filter((product): product is Product => Boolean(product));

  if (!products.length) {
    return new NextResponse("Unknown product.", { status: 404 });
  }

  const bytes = await buildPdf(products, size);
  return pdfResponse(bytes, fileNameFor(products, size), false);
}

function pdfResponse(bytes: Uint8Array, filename: string, publicCache: boolean): NextResponse {
  return new NextResponse(bytes as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": publicCache ? "public, max-age=3600" : "no-store, max-age=0",
    },
  });
}
