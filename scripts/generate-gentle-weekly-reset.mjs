// Generate print-ready PDFs for The Gentle Weekly Reset Kit.
// Renders from the authoritative Worker renderer (src/services/pdf/products.ts)
// via esbuild, so print PDFs always match the downloaded PDFs. No duplicated layout.
import * as esbuild from 'esbuild';
import { pathToFileURL } from 'node:url';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'products', 'gentle-weekly-reset', 'print');
const tmpDir = path.join(root, '.qfbuild');
mkdirSync(outDir, { recursive: true });
mkdirSync(tmpDir, { recursive: true });

const bundlePath = path.join(tmpDir, 'bundle.mjs');
await esbuild.build({
  entryPoints: [path.join(root, 'src', 'services', 'pdf', 'build.ts')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: bundlePath,
  logLevel: 'silent',
});

const { buildPdf, productsForSlugs } = await import(pathToFileURL(bundlePath).href);
const products = productsForSlugs(['gentle-weekly-reset']);

for (const size of ['a4', 'letter']) {
  const bytes = await buildPdf(products, size);
  const file = path.join(outDir, `gentle-weekly-reset-${size}.pdf`);
  writeFileSync(file, bytes);
  console.log(`${file}: ${bytes.length} bytes`);
}

rmSync(tmpDir, { recursive: true, force: true });
console.log('done');