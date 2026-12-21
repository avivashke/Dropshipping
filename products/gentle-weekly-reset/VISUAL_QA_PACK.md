# Visual QA Pack — The Gentle Weekly Reset Kit (DRAFT, for Aviv)

**Status:** Draft only. Not published. Nothing deployed, pushed, or spent.
**Purpose:** One file Aviv opens to run the visual approval. Lists every artifact with exact path, dimensions and size, plus the automated checks I could run without eyes.
**Companion:** `LISTING_COPY_PACK.md` §11 (mockup check list), `APPROVAL_PACK.md` (launch-flip steps).

---

## 1. Automated checks run (no eyes needed) — results

| Check | Tool | Result |
|---|---|---|
| PDF A4 page count | PyMuPDF | 15 pages ✓ |
| PDF A4 page size | PyMuPDF | 595.28 × 841.89 pt (A4) ✓ |
| PDF Letter page count | PyMuPDF | 15 pages ✓ |
| PDF Letter page size | PyMuPDF | 612.00 × 792.00 pt (Letter) ✓ |
| PDF cover text | PyMuPDF | "Undated · A4 + US Letter · 15 pages" ✓ |
| PDF placeholder/lorem text | PyMuPDF | none found ✓ |
| PDF metadata dates | PyMuPDF | fixed 2026-01-01 (reproducible) ✓ |
| Pin PNG dimensions (×4) | Pillow | 1000 × 1500 px, RGB, PNG ✓ |
| Mockup PNG dimensions (×3) | Pillow | 1184 × 880 px, RGB ✓ |
| Title length | manual | 106 chars (Etsy max 140) ✓ |
| Tag count | manual | 13 tags (Etsy max 13) ✓ |
| Tag length (each) | manual | all ≤ 20 chars ✓ |
| Meta description length | manual | 153 chars (max 160) ✓ |
| Price consistency (code) | grep | catalog.ts: 1200 / 1800 / 1400 cents = $12 / $18 / $14 ✓ |
| Price consistency (docs) | grep | $12 / $18 / $14 across APPROVAL_PACK, LAUNCH_CHECKLIST, LISTING_COPY_PACK, LISTING_DRAFT ✓ |
| Placeholder/lorem in md files | grep | none (only intentional "placeholder"/"TBD" wording in PRICING_TEST_MATRIX and SECOND_VARIANT_PLAN) ✓ |
| draft:true in catalog | grep | `src/services/catalog.ts:311` ✓ |
| active=0 in migration | grep | `migrations/0005_gentle_weekly_reset_draft.sql` (last VALUES row 0) ✓ |
| pins.json gentle-weekly entries | grep | 0 ✓ |
| index.html gentle-weekly entries | grep | 0 ✓ |
| npm run typecheck | tsc | 0 errors ✓ |
| npm run dry-run | wrangler | 59 assets, 1140.08 KiB, no deploy ✓ |

**Inconsistencies found and fixed:** none. All metadata, dimensions and prices agree.

---

## 2. File index (exact paths + dimensions + sizes)

### 2.1 Pin PNGs (1000 × 1500, PNG, RGB) — draft, NOT in pins.json

| # | Path | Size (bytes) | Board | Mockup used |
|---|---|---|---|---|
| 1 | `public/pins/gentle-weekly-reset-1.png` | 624,967 | WEEKLY RESET | mockup-1 (fridge) |
| 2 | `public/pins/gentle-weekly-reset-2.png` | 849,771 | PRINTABLE CLEANING SCHEDULE | mockup-2 (flatlay) |
| 3 | `public/pins/gentle-weekly-reset-3.png` | 823,662 | HOME RESET | mockup-3 (living) |
| 4 | `public/pins/gentle-weekly-reset-4.png` | 851,640 | EVENING RESET | mockup-2 (flatlay) |
| gen | `scripts/generate-gentle-weekly-reset-pins.py` | — | — | regenerates all 4 |

### 2.2 Print PDFs (15 pages each)

| Path | Size (bytes) | Page size (pt) | Pages |
|---|---|---|---|
| `products/gentle-weekly-reset/print/gentle-weekly-reset-a4.pdf` | 64,029 | 595.28 × 841.89 | 15 |
| `products/gentle-weekly-reset/print/gentle-weekly-reset-letter.pdf` | 61,854 | 612.00 × 792.00 | 15 |

### 2.3 Mockups (1184 × 880, RGB)

| # | Full PNG | Web JPG | Size (PNG bytes) | Used in |
|---|---|---|---|---|
| 1 | `products/gentle-weekly-reset/mockups/mockup-1-fridge.png` | `mockups/mockup-1-fridge-web.jpg` | 1,805,360 | Pin 1 |
| 2 | `products/gentle-weekly-reset/mockups/mockup-2-flatlay.png` | `mockups/mockup-2-flatlay-web.jpg` | 2,249,825 | Pins 2, 4 |
| 3 | `products/gentle-weekly-reset/mockups/mockup-3-living.png` | `mockups/mockup-3-living-web.jpg` | 2,294,938 | Pin 3 |

### 2.4 Copy + source

| Path | Purpose |
|---|---|
| `products/gentle-weekly-reset/LISTING_COPY_PACK.md` | Final title/description/tags/FAQ/price + mockup check list (this pack's companion) |
| `products/gentle-weekly-reset/LISTING_DRAFT.md` | Full listing (title, description, tags, FAQ, delivery) |
| `products/gentle-weekly-reset/SEO.md` | Audited SEO (106-char title, 13 tags ≤20 chars, 153-char meta) |
| `products/gentle-weekly-reset/APPROVAL_PACK.md` | Approval-ready QA pack (files, copy, pricing, flip steps, rollback) |
| `products/gentle-weekly-reset/LAUNCH_CHECKLIST.md` | One-page launch checklist with QA table |
| `products/gentle-weekly-reset/source/layout.html` | Source layout |
| `products/gentle-weekly-reset/source/data.json` | Source data |
| `products/gentle-weekly-reset/pins-ready.json` | 4 ready pin entries (not merged into pins.json) |

---

## 3. What Aviv must visually check (on a real device)

Full list in `LISTING_COPY_PACK.md` §11.3. Short version:

1. Pin text legibility at phone size (~300 px wide): headline + subtitle readable, no awkward wraps.
2. Mockup photo clarity inside the pin (820 px wide): no blur, no jagged corners.
3. Brand look: cream (244,241,234) / ink (32,30,28) / accent (150,90,50), serif headline + sans body, calm.
4. Fridge mockup (Pin 1): printed page on a real fridge, readable, not cut off, no glare.
5. Flatlay mockup (Pins 2, 4): crisp paper, shadow, legible content.
6. Living mockup (Pin 3): lifestyle, not cluttered; reset page is the focus.
7. Footer: "quietfold.co" and "Instant PDF · A4 + US Letter" readable, not cramped.
8. No typos in any pin (label, headline, subtitle, footer).
9. Color on ≥2 devices (phone + laptop) for cream/accent shift.
10. Mockup order in gallery: fridge → flatlay → living (matches pins 1, 2, 3).
11. Both PDFs opened in a reader (A4 and Letter) on real paper.
12. The 3 mockup photos on a real device.

---

## 4. Pass / fail

- **Pass** = all 12 visual items above look right to Aviv + copy/pricing approved.
- **Fail** = any item wrong → regenerate via `python scripts/generate-gentle-weekly-reset-pins.py` (pins) or `node scripts/generate-gentle-weekly-reset.mjs` (PDFs), then re-run this pack's automated checks.
- On pass: run launch-flip steps in `APPROVAL_PACK.md` §5 (Aviv approves first; no deploy until then).

---

## 6. Accessibility / legibility audit (measured)

### 6.1 Contrast (WCAG, relative luminance)

| Pair | Ratio | WCAG AA (normal 4.5) | WCAG AAA (7.0) |
|---|---|---|---|
| INK (32,30,28) on CREAM (244,241,234) | 14.73:1 | pass | pass |
| MUTED (92,88,84) on CREAM | 6.25:1 | pass | fail |
| ACCENT (150,90,50) on CREAM | 4.89:1 | pass (borderline) | fail |
| Footer rule (210,205,195) on CREAM | 1.40:1 | n/a (decorative, not text) | n/a |

Notes: ACCENT is the lowest passing pair. If Aviv wants AAA on the label, darken the accent in a future redesign (needs approval). Footer rule is decorative only.

### 6.2 Text size at Pinterest phone scale (~300 px wide, scale 0.30x)

Pin source is 1000 x 1500 px.

| Element | Source size | Scaled size | Risk |
|---|---|---|---|
| Label (uppercase, accent) | 26 px | ~7.8 px | borderline small; verify legibility |
| Headline (serif) | 62 px | ~18.6 px | fine |
| Subtitle (sans) | 24 px | ~7.2 px | small; acceptable for secondary text |
| Footer (sans) | 20-22 px | ~6.0-6.6 px | very small; may be unreadable on phone |

Flag: footer text is the main legibility risk at phone scale. A future redesign could bump footer to 26 px+ (needs Aviv approval). No change made now.

### 6.3 Crop / layout risks (from generator layout)

- Mockup placed at y = subtitle_bottom + 30, width 820 px, centered (x = 90). No horizontal crop; 45 px side margins.
- Mockup height clamped if it would exceed H - 120 px. With 2-line subtitles, mockup bottom lands ~1000 px, leaving ~500 px to footer at 1448 px. No overflow.
- Long subtitle (3 lines) would push mockup down and shorten it. All four pins use 2-line subtitles. Verify no clipping in visual check.
- Shadow offset 20/12 px extends 20 px beyond mockup box; stays inside canvas (mockup right edge 910 + 20 = 930 < 1000). No clip.

### 6.4 Mockup photo risks

- Mockups are digital composites (1184 x 880, 4:3), not photos of real printed pages. Text on the printed page inside the photo may be small or affected by glare/angle. Flag for real-device visual check.
- Mockup-2 (flatlay) is reused for pins 2 and 4; if the flatlay photo has a flaw, both pins inherit it. Verify once.

### 6.5 Result

No automated failure. Risks are legibility-at-phone-scale and composite-mockup fidelity, both requiring Aviv's visual check. No redesign performed.

---

## 7. Alt text + image file-name / SEO pack

### 7.1 Recommended file names (keep current; already slug-based and SEO-friendly)

| Asset | Current file name | Recommended | Action |
|---|---|---|---|
| Pin 1 | gentle-weekly-reset-1.png | keep | none |
| Pin 2 | gentle-weekly-reset-2.png | keep | none |
| Pin 3 | gentle-weekly-reset-3.png | keep | none |
| Pin 4 | gentle-weekly-reset-4.png | keep | none |
| Mockup 1 | mockup-1-fridge.png | keep | none |
| Mockup 2 | mockup-2-flatlay.png | keep | none |
| Mockup 3 | mockup-3-living.png | keep | none |
| Storefront | gentle-weekly-reset.jpg | keep | none |

No renames: all names include the product slug and are descriptive. Renaming would break pins-ready.json, catalog.ts imageUrl, and the pin generator.

### 7.2 Alt text (SEO + accessibility)

| Asset | Alt text |
|---|---|
| Pin 1 | Gentle Weekly Reset printable kit — one room a day, twenty minutes, fifteen undated pages, A4 and US Letter PDF, fridge weekly zone plan |
| Pin 2 | Twenty-minute kitchen reset checklist printable — counters, sink, fridge, bins, floor; part of the Gentle Weekly Reset Kit |
| Pin 3 | Ten-minute guests coming emergency cleaning reset printable — bathroom, kitchen, living, air and light |
| Pin 4 | Morning and evening reset routine printable — five minutes each, undated, part of the Gentle Weekly Reset Kit |
| Mockup 1 | Printed Gentle Weekly Reset fridge page stuck on a refrigerator with the weekly zone plan visible |
| Mockup 2 | Flat lay of printed Gentle Weekly Reset checklist pages on a desk with a pen |
| Mockup 3 | Living room with a printed Gentle Weekly Reset page on a coffee table |
| Storefront image | The Gentle Weekly Reset Kit — fifteen-page undated printable home reset system with fridge zone plan and room checklists |

### 7.3 Where alt text is stored

- Pins: added `alt` field to each entry in `products/gentle-weekly-reset/pins-ready.json` (metadata source for Pinterest seeding). Done.
- Mockups and storefront image: alt text documented here; will be applied to any `<img>` tag when the product goes live (draft, not rendered yet). No code change now.
- Pinterest pin uploads: use the `alt` field as the image alt when seeding pins (seedPinterestQueue / publishNextQueuedPin). Requires the seeder to read the new field; flag as a small follow-up when un-drafting.

### 7.4 Pinterest / image SEO notes

- Pinterest reads image file names and alt text; current names and alt text above are keyword-rich (weekly reset, cleaning checklist, printable, A4, US Letter, undated).
- Keep pin images at 1000 x 1500 (2:3) for Pinterest. Done.
- Do not add text smaller than ~12 px source (4 px at phone scale) in future pin designs; current footer is ~20 px source (~6 px scaled) and is the smallest element.

---

## 8. Guardrails (unchanged)

- `draft: true` stays in `src/services/catalog.ts`.
- `active = 0` stays in the DB migration.
- Pins stay out of `public/pins/pins.json` and `public/index.html`.
- No commit, push, deploy, publish, upload, listing activation, price approval, or spend.
- Secrets: env var names only; no values stored in repo.

**No commit, push, deploy, publish, or spend performed.**

- `draft: true` stays in `src/services/catalog.ts`.
- `active = 0` stays in the DB migration.
- Pins stay out of `public/pins/pins.json` and `public/index.html`.
- No commit, push, deploy, publish, upload, listing activation, price approval, or spend.
- Secrets: env var names only; no values stored in repo.

**No commit, push, deploy, publish, or spend performed.**
