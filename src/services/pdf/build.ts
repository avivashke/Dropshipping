import { Sheet, type SizeKey } from './sheet';
import { RENDERERS, renderBundle } from './products';
import type { PdfKind, Product } from '../../types';
import { DEFAULT_PRODUCTS, getProduct } from '../catalog';

/**
 * Builds one print-ready PDF for the purchased products directly on Cloudflare Workers.
 * The bundle wins over its parts, and the free checklist is added as a bonus on multi-planner orders.
 */
export async function buildPdf(products: Product[], size: SizeKey): Promise<Uint8Array> {
  const kinds = new Set<PdfKind>();
  let title = 'Quietfold Printable Planner';

  for (const product of products) {
    if (product.pdf === 'bundle') {
      kinds.clear();
      kinds.add('bundle');
      title = product.name;
      break;
    }
    kinds.add(product.pdf);
    title = products.length === 1 ? product.name : 'Quietfold Planner Collection';
  }

  if (kinds.size === 0) kinds.add('free');
  if (kinds.size > 1 && !kinds.has('bundle')) kinds.add('free');

  const sheet = await Sheet.create(size);
  for (const kind of kinds) {
    if (kind === 'bundle') renderBundle(sheet);
    else RENDERERS[kind](sheet, { cover: true });
  }

  sheet.pdf.setTitle(title);
  sheet.pdf.setAuthor('Quietfold Studio');
  sheet.pdf.setSubject('Undated printable planner · A4 and US Letter');
  sheet.pdf.setCreator('quietfold.co');
  sheet.pdf.setProducer('Quietfold');
  // Fixed dates keep output byte-stable across runs (reproducible print + download PDFs).
  const fixedDate = new Date('2026-01-01T00:00:00.000Z');
  sheet.pdf.setCreationDate(fixedDate);
  sheet.pdf.setModificationDate(fixedDate);
  return sheet.pdf.save();
}

export function productsForSlugs(slugs: string[], catalog: Product[] = DEFAULT_PRODUCTS): Product[] {
  return slugs
    .map((slug) => getProduct(slug, catalog))
    .filter((p): p is Product => Boolean(p));
}

export function fileNameFor(products: Product[], size: SizeKey): string {
  const bundle = products.find((p) => p.pdf === 'bundle');
  if (bundle) return `quietfold-complete-collection-${size}.pdf`;
  const one = products.length === 1 ? products[0].slug : 'planner-collection';
  return `quietfold-${one}-${size}.pdf`;
}
