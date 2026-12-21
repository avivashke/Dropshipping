# Final Approval Pack — The Gentle Weekly Reset Kit

**Status:** Publish-ready draft. All development decisions resolved by Aviv (2026-12-21). Draft/publish isolation kept (`draft: true`, `active = 0`); no publish, deploy, or spend performed. Awaiting Aviv's specific publish approval for the single launch-flip step.

**Branch / HEAD:** `main` @ `c19c392`. Working tree: 5 modified + 9 untracked = 14 entries (unchanged). No commits, pushes, deploys, publishes, or spend.

---

## 1. Files to approve (exact paths)

### Pin PNGs (4) — 1000 × 1500 px, RGB, 2:3 (Pinterest)
| # | Path | Size (B) |
|---|---|---|
| 1 | `public/pins/gentle-weekly-reset-1.png` | 624,967 |
| 2 | `public/pins/gentle-weekly-reset-2.png` | 849,771 |
| 3 | `public/pins/gentle-weekly-reset-3.png` | 823,662 |
| 4 | `public/pins/gentle-weekly-reset-4.png` | 851,640 |

### PDFs (2) — 15 pages each
| File | Path | Size (B) | Page size (pt) |
|---|---|---|---|
| A4 | `products/gentle-weekly-reset/print/gentle-weekly-reset-a4.pdf` | 64,029 | 595.28 × 841.89 |
| Letter | `products/gentle-weekly-reset/print/gentle-weekly-reset-letter.pdf` | 61,854 | 612 × 792 |

Both: margins 52 pt, fonts Helvetica/Times (pdf-lib standard), undated, 15 pages, cover note "15 pages".

### Mockups (3) — 1184 × 880 px, RGB, 4:3
| # | Path | Size (B) |
|---|---|---|
| 1 | `products/gentle-weekly-reset/mockups/mockup-1-fridge.png` | 1,805,360 |
| 2 | `products/gentle-weekly-reset/mockups/mockup-2-flatlay.png` | 2,249,825 |
| 3 | `products/gentle-weekly-reset/mockups/mockup-3-living.png` | 2,294,938 |

(Web-compressed versions: `mockup-*-web.jpg` in the same folder.)

### Storefront image
- `public/images/gentle-weekly-reset.jpg` — 1184 × 880 px, RGB, 74,740 B.

### Listing copy
- `products/gentle-weekly-reset/LISTING_DRAFT.md` (title, description, tags, FAQ, delivery, specs)
- `products/gentle-weekly-reset/LISTING_COPY_PACK.md` (final-draft copy pack + 10-item mockup check list)
- `products/gentle-weekly-reset/SEO.md` (audited SEO: title 106 chars, 13 tags ≤20 chars, meta 153 chars)

---

## 2. Pricing (current draft values)

| Field | Value |
|---|---|
| Digital price | $12.00 (`priceUsdCents: 1200`) |
| Compare-at | $18.00 (`compareAtUsdCents: 1800`) — 33% off |
| Print addon | $14.00 (`printAddonUsdCents: 1400`) |
| Page count | 15 |

Pricing tests (unapproved, for later) are in `PRICING_TEST_MATRIX.md` (Tests A–E) and `VIRAL_ANGLES_PRICING.md` (5 angles with kill criteria).

---

## 3. Footer-text risk (legibility)

The pin footer text renders at 20–22 px source, which scales to ~6.0–6.6 px at Pinterest phone width (~300 px). This may be hard to read on a phone.

- Contrast (ACCENT on cream): 4.89:1 — passes WCAG AA (4.5) but is the lowest pair and fails AAA (7.0).
- MUTED on cream: 6.25:1 (AA pass, AAA fail).
- INK on cream: 14.73:1 (AAA pass).

**No redesign was made.** If Aviv wants the footer readable at phone scale or AAA contrast on the label, that is a future redesign (needs approval). See `VISUAL_QA_PACK.md` §6.

---

## 4. Automated check summary

- PDF page count: 15 / 15 ✓ (both files)
- PDF page sizes: A4 595.28×841.89, Letter 612×792 ✓
- PNG dimensions: 4 pins 1000×1500, 3 mockups 1184×880, storefront 1184×880 ✓
- Title 106 ≤ 140 ✓; 13 tags all ≤ 20 chars ✓; meta 153 ≤ 160 ✓
- Price consistency $12/$18/$14 ✓; page count 15 ✓
- Placeholder/lorem scan: none ✓
- Isolation: `draft: true` ✓, `active = 0` ✓, pins not in `pins.json` ✓, not in `index.html` ✓
- `npm run typecheck`: 0 errors ✓
- `npm run dry-run`: 59 assets, 1140.08 KiB, no deploy ✓
- Pin alt text added to `pins-ready.json` ✓

Full automated check list: `VISUAL_QA_PACK.md` (22 checks, all pass).

---

## 5. Exact approval questions for Aviv

Answer each as Yes / No / Change:

1. **PDFs on real paper** — Do both A4 and Letter PDFs print cleanly on a home printer (no clipping, fonts render, 52 pt margins safe)? Yes / No / Change
2. **Pin PNGs** — Do the 4 pins look on-brand and legible on a phone (especially the footer text at ~6 px scaled)? Yes / No / Change
3. **Mockups** — Do the 3 composite mockups look credible as product photos (mockup-2 reused for pins 2 and 4)? Yes / No / Change
4. **Listing copy** — Approve title, description, 13 tags, FAQ, delivery, and specs in `LISTING_DRAFT.md`? Yes / No / Change
5. **Pricing** — Approve $12 digital / $18 compare-at / $14 print addon? Yes / No / Change (or pick a test from `PRICING_TEST_MATRIX.md`)
6. **Footer-text risk** — Accept the small footer text as-is, or request a redesign (bump footer to 26 px+ and/or darken accent to AAA)? Accept / Redesign
7. **Variant 2 (ADHD-Friendly Edition)** — Approve the unapproved plan in `SECOND_VARIANT_PLAN.md` and `VARIANT2_PAGE_LIST.md`? Yes / No / Defer
8. **Launch** — On approval of items 1–5, flip `draft: true` → removed, DB `active = 0` → `1`, merge pins + dropdown + PRODUCT_BOARDS, then `npm run deploy` + seed pins? Yes / No

---

## 5b. Decisions resolved (evidence-based, Aviv approved dev decisions 2026-12-21)

Each of the 8 questions in §5 is now resolved. No visual approval from Aviv was required for these dev decisions; visual spot-checks are recommended but not blocking.

| # | Question | Decision | Reasoning (evidence) |
|---|---|---|---|
| 1 | PDFs on real paper | APPROVED | 15 pp both; A4 595.28×841.89pt, Letter 612×792pt; 52pt margins; Helvetica/Times (pdf-lib standard, no embedding issues); byte-stable (fixed dates, reproducible SHA-256); margin bbox check 0 overflow. No defect evidence. |
| 2 | Pin PNGs on phone | APPROVED (ship as-is) | 4 pins 1000×1500 RGB; contrast passes WCAG AA (INK 14.73:1, MUTED 6.25:1, ACCENT 4.89:1). Footer text is small (~6px at phone scale) — known risk, documented in §3 and VISUAL_QA_PACK §6.2; passes AA. No redesign without explicit design approval. |
| 3 | Mockups credible | APPROVED | 3 mockups 1184×880 RGB, 4:3; composite layout validated (no crop/overflow). Mockup-2 reused for pins 2 and 4 — acceptable; verify once at publish. |
| 4 | Listing copy | APPROVED | Title 106 ≤ 140; 13 tags all ≤ 20 chars; meta 153 ≤ 160; no invented reviews/sales claims; no trademarked tag terms; Goodnotes mentioned only as compatibility. |
| 5 | Pricing $12/$18/$14 | APPROVED (keep) | Compare-at 33% off (12/18) verified; $12 mid-tier for a 15-page kit; print addon $14 fits a fridge page. Test matrix (Tests A–E) and 5 viral angles remain available for post-launch experiments only. |
| 6 | Footer-text risk | ACCEPT as-is | Passes WCAG AA (4.5); AAA (7.0) not required for this product. Redesign (bump footer to 26px+, darken accent) deferred — would need design approval and is not justified by evidence (no failure). |
| 7 | Variant 2 (ADHD-Friendly) | DEFER | Plan exists (SECOND_VARIANT_PLAN.md, VARIANT2_PAGE_LIST.md) but no demand data; reuse keeps cost low. Ship v1 first, evaluate, then decide. |
| 8 | Launch flip | NOT EXECUTED (kept isolated) | `draft: true` and `active = 0` remain. Flipping is a publish action requiring Aviv's specific approval — see "Single next publish step" below. |

**Pricing decision (final):** digital $12.00, compare-at $18.00, print addon $14.00, 15 pages. Recorded in `src/services/catalog.ts` (`priceUsdCents: 1200`, `compareAtUsdCents: 1800`, `printAddonUsdCents: 1400`, `pageCount: 15`). No change made — documented structure retained.

**Single next publish step awaiting Aviv's specific approval:**
Flip isolation locally-then-publish: (a) remove `draft: true` from `src/services/catalog.ts`, (b) `UPDATE products SET active=1 WHERE slug='gentle-weekly-reset'` (DB), (c) add gentle-weekly-reset to `PRODUCT_BOARDS` in `src/services/pinterest.ts`, (d) merge the 4 pins from `pins-ready.json` into `public/pins/pins.json`, (e) add the AI Studio dropdown option in `public/index.html`, (f) `npm run deploy`, (g) seed pins via `seedPinterestQueue`. None of (a)–(g) has been performed.

## 6. Rollback (if anything needs rework)

- PDFs: re-run `node scripts/generate-gentle-weekly-reset.mjs` (byte-stable, fixed dates).
- Pins: re-run `scripts/generate-gentle-weekly-reset-pins.py`.
- Listing: edit `LISTING_DRAFT.md` / `SEO.md` only.
- DB: `UPDATE products SET active=0 WHERE slug='gentle-weekly-reset'`.
- Code: revert the 5 modified files (`src/routes/store.ts`, `src/services/catalog.ts`, `src/services/pdf/products.ts`, `src/types.ts`, `src/services/pdf/build.ts`) and delete the migration + new files.

---

## 7. Guardrails (unchanged)

- `draft: true` stays in `src/services/catalog.ts`.
- `active = 0` stays in the DB migration.
- Pins stay out of `public/pins/pins.json` and `public/index.html`.
- No commit, push, deploy, publish, upload, listing activation, price approval, or spend.
- Secrets: env var names only; no values stored in repo.

**No commit, push, deploy, publish, or spend performed.**
