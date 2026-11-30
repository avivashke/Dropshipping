import { Sheet, type SizeKey } from "./sheet";
import { RENDERERS, renderBundle } from "./products";
import type { Product, PdfKind } from "../catalog";
import { getProduct } from "../catalog";

/**
 * Builds one print-ready PDF for the purchased products.
 * The bundle wins over its parts, and the free checklist is added as a bonus.
 */
export async function buildPdf(products: Product[], size: SizeKey): Promise<Uint8Array> {
  const kinds = new Set<PdfKind>();
  let title = "Quietfold printable planner";

  for (const product of products) {
    if (product.pdf === "bundle") {
      kinds.clear();
      kinds.add("bundle");
      title = product.name;
      break;
    }
    kinds.add(product.pdf);
    title = products.length === 1 ? product.name : "Quietfold planner collection";
  }

  if (kinds.size === 0) kinds.add("free");
  // A multi-planner purchase earns the bonus checklist; the bundle includes it.
  if (kinds.size > 1 && !kinds.has("bundle")) kinds.add("free");

  const sheet = await Sheet.create(size);
  for (const kind of kinds) {
    if (kind === "bundle") renderBundle(sheet);
    else RENDERERS[kind](sheet, { cover: true });
  }

  sheet.pdf.setTitle(title);
  sheet.pdf.setAuthor("Quietfold Studio");
  sheet.pdf.setSubject("Undated printable planner · A4 and US Letter");
  sheet.pdf.setCreator("quietfold.co");
  sheet.pdf.setProducer("Quietfold");
  return sheet.pdf.save();
}

export function pdfKindForSlugs(slugs: string[]): Product[] {
  const products = slugs
    .map((slug) => getProduct(slug))
    .filter((p): p is Product => Boolean(p));
  return products;
}

export function fileNameFor(products: Product[], size: SizeKey): string {
  const bundle = products.find((p) => p.pdf === "bundle");
  if (bundle) return `quietfold-complete-collection-${size}.pdf`;
  const one = products.length === 1 ? products[0].slug : "planner-collection";
  return `quietfold-${one}-${size}.pdf`;
}
