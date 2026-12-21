# Approval Pack — The Gentle Weekly Reset Kit (DRAFT)

**Status:** Draft only. Nothing is published, deployed, or flipped. Product stays `active = 0` (`draft: true`).
**Prepared for:** Aviv (visual + copy approval). **No spend, no publish, no deploy, no contact.**

## 1. Product identity
- Slug: `gentle-weekly-reset`
- Name: The Gentle Weekly Reset Kit
- Category: `home` · Kind: `single` · PDF kind: `reset`
- Price: **$12.00** digital · Compare-at: **$18.00** · Print addon: **$14.00**
- Pages: 15 (undated) · A4 595.28×841.89 pt + US Letter 612×792 pt · margins 52 pt
- Storefront image: `public/images/gentle-weekly-reset.jpg`

## 2. Files to review (paths)
**Pin images (1000×1500 PNG, draft, NOT in pins.json):**
- `public/pins/gentle-weekly-reset-1.png` (624,967 B) — WEEKLY RESET board
- `public/pins/gentle-weekly-reset-2.png` (849,771 B) — PRINTABLE CLEANING SCHEDULE board
- `public/pins/gentle-weekly-reset-3.png` (823,662 B) — HOME RESET board
- `public/pins/gentle-weekly-reset-4.png` (851,640 B) — EVENING RESET board
- Generator: `scripts/generate-gentle-weekly-reset-pins.py`

**Print PDFs (15 pages each):**
- `products/gentle-weekly-reset/print/gentle-weekly-reset-a4.pdf` (64,029 B)
- `products/gentle-weekly-reset/print/gentle-weekly-reset-letter.pdf` (61,854 B)

**Mockups (source photos):**
- `products/gentle-weekly-reset/mockups/mockup-1-fridge.png` (and `-web.jpg`)
- `products/gentle-weekly-reset/mockups/mockup-2-flatlay.png` (and `-web.jpg`)
- `products/gentle-weekly-reset/mockups/mockup-3-living.png` (and `-web.jpg`)

**Listing + copy:**
- `products/gentle-weekly-reset/LISTING_DRAFT.md` (title, description, tags, FAQ, delivery)
- `products/gentle-weekly-reset/SOCIAL_LAUNCH_POSTS.md` (4 pins, TikTok, Instagram)
- `products/gentle-weekly-reset/pins-ready.json` (4 ready pin entries)
- `products/gentle-weekly-reset/source/layout.html`, `source/data.json`

**Code + DB (already in repo, uncommitted):**
- `src/types.ts`, `src/services/pdf/products.ts`, `src/services/catalog.ts`, `src/routes/store.ts`
- `migrations/0005_gentle_weekly_reset_draft.sql`

## 3. Listing copy (yes/no)
Title: **The Gentle Weekly Reset Kit — 15-Page Printable Home Reset System | A4 + US Letter | Undated**
Subtitle: *One room a day. Twenty minutes. A calm house, without the overwhelm.*
Price: Digital $12 · Compare-at $18 · Print addon $14.
Description: 15 undated pages — fridge weekly zone plan, morning/evening 5-min resets, five 20-min room resets (kitchen, bathroom, living, bedroom, entrance), 10-min guests-are-coming reset, brain dump, 12-week tracker, monthly deep zone, notes.

## 4. Page list (15 pages, both sizes)
1 Cover · 2 How to use (20-min rule) · 3 Fridge weekly reset · 4 Morning reset · 5 Evening reset · 6 Kitchen · 7 Bathroom · 8 Living · 9 Bedroom · 10 Entrance · 11 Guests-coming · 12 Brain dump · 13 12-week tracker · 14 Monthly deep zone · 15 Notes (dot grid)

## 5. Launch-flip steps (only after approval)
1. Review PDFs in a reader (both sizes) + mockups + copy in `LISTING_DRAFT.md`.
2. Flip DB: `UPDATE products SET active = 1 WHERE slug = 'gentle-weekly-reset';`
3. Remove `draft: true` from the product entry in `src/services/catalog.ts` (optional; `priceCart` and `/api/catalog` already guard on `draft`).
4. Add the 4 entries from `pins-ready.json` into `public/pins/pins.json` AND add `'gentle-weekly-reset'` key to `PRODUCT_BOARDS` in `src/services/pinterest.ts`.
5. Pin images already generated at `/pins/gentle-weekly-reset-1..4.png` (1000×1500 PNG); verify visually, regenerate via `python scripts/generate-gentle-weekly-reset-pins.py` if needed.
6. Add `<option value="gentle-weekly-reset">The Gentle Weekly Reset Kit</option>` to the AI Studio dropdown in `public/index.html` (only after product is live in DB).
7. Redeploy: `npm run deploy` (only after steps 1–6 approved).
8. Seed pins: call `seedPinterestQueue` (auto-seeds on first cron run when queue empty; queue is not empty, so seed manually or clear queue first — safe to add 4 more).

## 6. Rollback
- Re-hide: `UPDATE products SET active = 0 WHERE slug = 'gentle-weekly-reset';` and redeploy with `draft: true` restored.
- Remove pins: delete the 4 rows from `pinterest_queue` where `product_slug = 'gentle-weekly-reset'` (status `queued` only; do not delete `posted` rows without archiving).
- Revert code: `git checkout -- src/` then remove untracked product files if needed. Change set is uncommitted on `main`.

## 7. Inconsistencies found and fixed (draft files only)
- `migrations/0005_gentle_weekly_reset_draft.sql`: `page_count` was 14, corrected to 15 (matches catalog, PDFs, cover note).
- `LISTING_DRAFT.md` "What's inside": listed 14 items, corrected to 15 by adding item 15 "Notes (dot grid)".
- No other inconsistencies: title, price ($12/$18/$14), page count (15) consistent across catalog, LAUNCH_CHECKLIST, SOCIAL_LAUNCH_POSTS, pins-ready.json.

## 8. Verified (this run)
- `npm run typecheck` passed (0 errors).
- `npm run dry-run` passed (59 assets, 1139.93 KiB, no deploy).
- `public/pins/pins.json`: 0 `gentle-weekly` entries (unchanged).
- `public/index.html`: 0 `gentle-weekly` entries (unchanged, no dropdown).
- Product still draft: `active = 0` in migration; `draft: true` in catalog.
- 4 pin PNGs: 1000×1500, PNG, RGB (verified via Pillow).

## 9. What still needs Aviv's visual approval
- The 4 pin PNGs on a real device (text legibility, mockup crop, brand look).
- Both PDFs opened in a reader (A4 and Letter) on real paper.
- The 3 mockup photos.
- Listing copy and pricing in `LISTING_DRAFT.md`.

## 10. Git state (proof)
- Branch: `main`
- Uncommitted files: 14 (5 modified, 9 untracked)
- Modified: `src/routes/store.ts`, `src/services/catalog.ts`, `src/services/pdf/products.ts`, `src/types.ts`, `src/services/pdf/build.ts` (fixed-date reproducibility).
- No commits, pushes, deploys, or publishes performed.
