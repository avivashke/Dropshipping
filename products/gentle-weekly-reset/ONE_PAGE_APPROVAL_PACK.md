# One-Page Approval Pack — The Gentle Weekly Reset Kit

Status: Publish-ready draft. `draft: true`, `active = 0`. No publish, deploy, or spend.

## Files to approve (paths)
- Pins (4 PNGs, 1000×1500): `public/pins/gentle-weekly-reset-{1..4}.png`
- PDFs (15 pp each): `products/gentle-weekly-reset/print/gentle-weekly-reset-a4.pdf`, `...-letter.pdf`
- Mockups (3 PNGs, 1184×880): `products/gentle-weekly-reset/mockups/mockup-{1,2,3}-*.png` (web JPGs alongside)
- Storefront image: `public/images/gentle-weekly-reset.jpg`
- Listing copy: `LISTING_DRAFT.md`, `LISTING_COPY_PACK.md`, `SEO.md`

## Pricing decision needed
- Digital $12.00 / Compare-at $18.00 (33% off) / Print addon $14.00 / 15 pages.
- Approve as-is, or pick a test from `PRICING_TEST_MATRIX.md`.

## Checks passed
- Typecheck 0 errors; dry-run 62 assets, ~1154 KiB, no deploy.
- PDFs 15 pp each; pins 1000×1500; mockups 1184×880; WCAG AA contrast passes.
- Isolation: draft:true=1, gentle active=0, gentle pins in pins.json=0, index.html=0, PRODUCT_BOARDS=0.

## Single next publish step (needs your specific approval)
(a) remove `draft: true` in `src/services/catalog.ts`
(b) `UPDATE products SET active=1 WHERE slug='gentle-weekly-reset'`
(c) add gentle to `PRODUCT_BOARDS` in `src/services/pinterest.ts`
(d) merge 4 pins into `public/pins/pins.json`
(e) add AI Studio dropdown option in `public/index.html`
(f) `npm run deploy`
(g) seed pins via `seedPinterestQueue`

## New local work (this step)
- Marketing-drafts approval queue on migration 0007: `src/services/marketing.ts`, admin API routes, `/api/go/:slug` redirect, weekly cron branch. All drafts default `draft`, no external posting. Commits `3fa9865`, `89b6192`.

## Guardrails
- No publish, deploy, push, spend, outreach, or account creation performed.
- Secrets by env var name only.

Reply with approval for: PDFs, pins, mockups, listing copy, pricing, and the launch flip.