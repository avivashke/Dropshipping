# Launch Checklist — The Gentle Weekly Reset Kit (DRAFT)

**Status:** Draft only. Do NOT set active=1, deploy, publish, spend, or contact anyone until approved.

## Product
- Slug: `gentle-weekly-reset` · Category: `home` · Kind: `single`
- Price: **$12.00** digital · Compare-at: $18.00 · Print addon: $14.00
- Pages: 15 · Undated · A4 (595.28×841.89pt) + US Letter (612×792pt) · margins 52pt
- DB row: `migrations/0005_gentle_weekly_reset_draft.sql` inserts `active = 0`

## Exact files
- Code: `src/types.ts`, `src/services/pdf/products.ts`, `src/services/catalog.ts`, `src/routes/store.ts`
- Migration: `migrations/0005_gentle_weekly_reset_draft.sql`
- PDFs: `products/gentle-weekly-reset/print/gentle-weekly-reset-a4.pdf` (15 pp, 64029 B), `...-letter.pdf` (15 pp, 61854 B)
- Listing: `products/gentle-weekly-reset/LISTING_DRAFT.md`
- Social: `products/gentle-weekly-reset/SOCIAL_LAUNCH_POSTS.md`
- Source: `products/gentle-weekly-reset/source/layout.html`, `source/data.json`
- Mockups: `products/gentle-weekly-reset/mockups/mockup-1/2/3-*-web.jpg`
- Storefront image: `public/images/gentle-weekly-reset.jpg`
- Generator: `scripts/generate-gentle-weekly-reset.mjs`
- Pins (ready, NOT merged): `products/gentle-weekly-reset/pins-ready.json`
- Pin images (draft, 1000x1500 PNG, generated, NOT in pins.json): `public/pins/gentle-weekly-reset-1..4.png` (624967, 849771, 823662, 851640 B) + generator `scripts/generate-gentle-weekly-reset-pins.py`
- This checklist: `products/gentle-weekly-reset/LAUNCH_CHECKLIST.md`

## Approval flip: draft -> live
1. Review PDFs in a reader (both sizes) and mockups; approve copy in `LISTING_DRAFT.md`.
2. Flip DB: `UPDATE products SET active = 1 WHERE slug = 'gentle-weekly-reset';` (run via `npm run db:migrate:remote` after editing migration to active=1, or direct D1 update).
3. Remove `draft: true` from the product entry in `src/services/catalog.ts` (or keep; `priceCart` and `/api/catalog` already guard on `draft`).
4. Add the 4 entries from `pins-ready.json` into `public/pins/pins.json` AND add a `'gentle-weekly-reset'` key to `PRODUCT_BOARDS` in `src/services/pinterest.ts` (board: "Home Organization & Cleaning Binders" or new "Gentle Weekly Reset" board).
5. Pin images already generated at `/pins/gentle-weekly-reset-1..4.png` (1000×1500 PNG) — verify visually before seeding; regenerate via `python scripts/generate-gentle-weekly-reset-pins.py` if needed.
6. Add `<option value="gentle-weekly-reset">The Gentle Weekly Reset Kit</option>` to the AI Studio dropdown in `public/index.html` (only after the product is live in DB, otherwise AI generate returns no catalog product).
7. Redeploy: `npm run deploy` (only after steps 1-6 approved).
8. Seed pins: call `seedPinterestQueue` (auto-seeds on first cron run when queue empty; queue is not empty, so seed manually or clear queue first — note: seeding while other pins queued just adds 4 more; safe).

## Rollback
- Re-hide: `UPDATE products SET active = 0 WHERE slug = 'gentle-weekly-reset';` and redeploy with `draft: true` restored.
- Remove pins: delete the 4 rows from `pinterest_queue` where `product_slug = 'gentle-weekly-reset'` (status 'queued' only; do not delete 'posted' rows without archiving).
- Revert code: `git checkout -- src/` then remove untracked product files if needed. Git currently has the change set uncommitted on `main`.

## Page-by-page QA (A4 + Letter, 15 pages each)
| Page | A4 | Letter | Issue / fix |
|---|---|---|---|
| 1 Cover | clean | clean | Fixed "14 pages" -> "15 pages" (cover note + catalog summary + listing + social) |
| 2 How to use | clean | clean | none |
| 3 Fridge weekly reset | clean | clean | none |
| 4 Morning reset | clean | clean | none |
| 5 Evening reset | clean | clean | none |
| 6 Kitchen reset | clean | clean | none |
| 7 Bathroom reset | clean | clean | none |
| 8 Living reset | clean | clean | none |
| 9 Bedroom reset | clean | clean | none |
| 10 Entrance reset | clean | clean | Aligned standalone script item 6 to "Lightbulb tested, batteries logged" (matches Worker renderer) |
| 11 10-min guests | clean | clean | none |
| 12 Brain dump | clean | clean | none |
| 13 12-week tracker | clean | clean | none |
| 14 Monthly deep zone | clean | clean | none |
| 15 Notes | clean | clean | none |

QA method: rendered every page of both PDFs to PNG at 2x (PyMuPDF), inspected visually; ran text-bbox margin check (52pt) on every page — 0 overflow; no drawing outside page bounds.

## Commands + results
- `node scripts/generate-gentle-weekly-reset.mjs` -> A4 15 pp 595.28×841.89pt 64029 B; Letter 15 pp 612×792pt 61854 B; both title "The Gentle Weekly Reset Kit"
- `npm run typecheck` -> pass (0 errors)
- `npm run dry-run` -> pass, 55 assets, upload 1139.93 KiB

## Why pins + dropdown were NOT added now
- `public/pins/pins.json` feeds the live Pinterest publisher (`seedPinterestQueue` + `publishNextQueuedPin` cron, 3 pins/day). There is no `draft`/`hidden` flag in `SeedPinItem` or `pinterest_queue`. Adding entries would seed and publish them before launch. Left ready in `pins-ready.json`.
- AI Studio dropdown in `public/index.html` is on the public storefront and resolves products via `loadProductsFromDb` (active=1 only). Adding a draft slug would (a) expose the draft to visitors and (b) fail to resolve a catalog product. Left as a ready snippet above. Add only after the product is live.

## Changed files (this QA pass)
- `src/services/pdf/products.ts` (cover note 14->15 pages)
- `src/services/catalog.ts` (summary 14->15 page)
- `scripts/generate-gentle-weekly-reset.mjs` (cover note + entrance item wording)
- `products/gentle-weekly-reset/LISTING_DRAFT.md` (14->15 page in title/SEO)
- `products/gentle-weekly-reset/SOCIAL_LAUNCH_POSTS.md` (14->15 pages)
- `products/gentle-weekly-reset/print/*.pdf` (regenerated)
- `products/gentle-weekly-reset/pins-ready.json` (new)
- `products/gentle-weekly-reset/LAUNCH_CHECKLIST.md` (new)

## Not done / needs Aviv
- Visual approval of PDFs + mockups (images not photographed on real paper).
- Pin images (1000×1500 PNG) not yet created.
- No deploy, no publish, no spend, no contact performed.