#!/usr/bin/env node
/**
 * printful-sync-reset-wall.mjs — Reset Wall Printful completion (designs 04–06 + tiers).
 *
 * WHY THIS IS A SCRIPT, NOT A LIVE RUN:
 * The Printful API token ("quietfold-worker") exists only as a write-only
 * Cloudflare Worker secret on the quietfold-worker Worker — it cannot be read
 * back. Run this script with a token that has access to the QuietFold store:
 *
 *   PRINTFUL_API_TOKEN=... node scripts/printful-sync-reset-wall.mjs           # dry-run (default)
 *   PRINTFUL_API_TOKEN=... node scripts/printful-sync-reset-wall.mjs --apply   # create missing products
 *
 * What it does (idempotent — existing sync products are matched by name and skipped):
 *   - Posters 12x18" for designs 04, 05, 06            -> retail $29.00
 *   - Framed posters 12x18" for designs 02–06          -> retail $69.00 (design 01 already exists)
 *   - Canvas 12x16" for designs 01–06                  -> retail $64.00 (survey band $59–69)
 *   Before creating anything it prints the in-account Printful BASE price for
 *   every variant it resolves, so the margin is verified against the survey
 *   (poster base $11.62, canvas base $23.41–25.00) before any retail price is set.
 *
 * The set-of-3 is intentionally NOT a Printful sync product: it is a
 * storefront-level bundle of the three individual posters (quietfold.org
 * product "reset-wall-set", $69) and is fulfilled as 3 poster orders.
 *
 * NOTE: Printful production orders stay in DRAFT until a payment method is
 * added to the Printful account (Printful dashboard -> Settings -> Billing).
 * Product setup here is free and does not change that.
 */

const API = 'https://api.printful.com';
const TOKEN = process.env.PRINTFUL_API_TOKEN || '';
const STORE_ID = process.env.PRINTFUL_STORE_ID || '19280664';
const BASE_URL = (process.env.QUIETFOLD_BASE_URL || 'https://quietfold.org').replace(/\/+$/, '');
const APPLY = process.argv.includes('--apply');

const DESIGNS = [
  { n: '01', phrase: 'Begin again, gently.' },
  { n: '02', phrase: 'One calm day at a time.' },
  { n: '03', phrase: 'Slow is a direction too.' },
  { n: '04', phrase: 'Rest is part of the work.' },
  { n: '05', phrase: 'Small steps, every day.' },
  { n: '06', phrase: 'Be where your feet are.' },
];

// [label, catalog type matchers, size, retail USD, designs covered]
const TIERS = [
  { key: 'poster', name: 'Poster', size: "12×18", retail: '29.00', designs: ['04', '05', '06'],
    match: (p) => /poster/i.test(p.title || p.type || '') && !/framed/i.test(p.title || '') },
  { key: 'framed', name: 'Framed Poster', size: "12×18", retail: '69.00', designs: ['02', '03', '04', '05', '06'],
    match: (p) => /framed/i.test(p.title || '') && /poster/i.test(p.title || '') },
  { key: 'canvas', name: 'Canvas', size: "12×16", retail: '64.00', designs: ['01', '02', '03', '04', '05', '06'],
    match: (p) => /canvas/i.test(p.title || p.type || '') },
];

async function pf(path, opts = {}) {
  const res = await fetch(`${API}${path}`, {
    ...opts,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'X-PF-Store-Id': STORE_ID,
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || (body.code && body.code >= 400)) {
    throw new Error(`Printful ${path} -> ${res.status} ${JSON.stringify(body).slice(0, 300)}`);
  }
  return body.result;
}

function syncName(tier, d) {
  return `The Reset Wall ${d.n} — ${d.phrase} (${tier.name} ${tier.size}")`;
}

async function main() {
  if (!TOKEN) {
    console.error('PRINTFUL_API_TOKEN is not set. The production token is a write-only Worker secret and cannot be read back — use a token with access to the QuietFold store (19280664).');
    process.exit(2);
  }
  console.log(`Mode: ${APPLY ? 'APPLY (creating missing products)' : 'DRY-RUN (no changes)'}`);
  console.log(`Store: ${STORE_ID} · Artwork base: ${BASE_URL}/images/reset-wall-NN.png\n`);

  const catalog = await pf('/products');
  const existing = await pf('/store/products?limit=100');
  const existingNames = new Set((existing || []).map((p) => p.name));

  let created = 0;
  let skipped = 0;
  for (const tier of TIERS) {
    const catProduct = (catalog || []).find(tier.match);
    if (!catProduct) {
      console.log(`!! No catalog product matched tier "${tier.key}" — skipping.`);
      continue;
    }
    const detail = await pf(`/products/${catProduct.id}`);
    const variant = (detail.variants || []).find((v) => (v.size || '').replace(/\s/g, '') === tier.size.replace(/\s/g, ''));
    if (!variant) {
      console.log(`!! Catalog product ${catProduct.id} (${catProduct.title}) has no ${tier.size}" variant — skipping tier "${tier.key}".`);
      continue;
    }
    console.log(`Tier ${tier.key}: catalog #${catProduct.id} "${catProduct.title}", variant ${variant.id} ${variant.size}" — Printful base price $${variant.price} -> retail $${tier.retail}`);
    for (const dn of tier.designs) {
      const d = DESIGNS.find((x) => x.n === dn);
      const name = syncName(tier, d);
      if (existingNames.has(name)) {
        console.log(`  = exists, skipped: ${name}`);
        skipped++;
        continue;
      }
      const payload = {
        sync_product: { name, thumbnail: `${BASE_URL}/images/reset-wall-${dn}.png` },
        sync_variants: [
          {
            variant_id: variant.id,
            retail_price: tier.retail,
            files: [{ url: `${BASE_URL}/images/reset-wall-${dn}.png` }],
          },
        ],
      };
      if (!APPLY) {
        console.log(`  + would create: ${name}`);
        created++;
        continue;
      }
      const made = await pf('/store/products', { method: 'POST', body: JSON.stringify(payload) });
      console.log(`  + created sync product ${made.id}: ${name}`);
      created++;
    }
  }
  console.log(`\nDone. ${APPLY ? 'Created' : 'Would create'}: ${created} · Already present: ${skipped}`);
  console.log('Reminder: orders remain DRAFT until a payment method is added in Printful (owner step).');
}

main().catch((e) => {
  console.error('FAILED:', e.message);
  process.exit(1);
});
