# Aviv Approval Pack — The Gentle Weekly Reset Kit

**Status:** Publish-ready draft. `draft: true` in `src/services/catalog.ts`, `active = 0` in DB migration. Nothing published, deployed, pushed, or spent. All items below await Aviv's visual approval.
**Prepared:** 2026-12-21 (scheduled check). Branch `main` @ HEAD `03846bd`. Working tree clean at time of writing.
**Rule:** Answer each checklist item Yes / No / Change in one reply. No publish, deploy, or spend until all required items are Yes.

---

## 1. Assets awaiting visual approval (paths + thumbnails)

### 1.1 Pin PNGs (4) — 1000 × 1500 px, RGB, 2:3 (Pinterest)

| # | Path | Size (B) | Board | Mockup used |
|---|---|---|---|---|
| 1 | `public/pins/gentle-weekly-reset-1.png` | 624,967 | WEEKLY RESET | mockup-1 (fridge) |
| 2 | `public/pins/gentle-weekly-reset-2.png` | 849,771 | PRINTABLE CLEANING SCHEDULE | mockup-2 (flatlay) |
| 3 | `public/pins/gentle-weekly-reset-3.png` | 823,662 | HOME RESET | mockup-3 (living) |
| 4 | `public/pins/gentle-weekly-reset-4.png` | 851,640 | EVENING RESET | mockup-2 (flatlay) |

View each PNG at 1000 × 1500. Check: headline + subtitle legible, mockup photo clear, brand colours (cream 244,241,234 / ink 32,30,28 / accent 150,90,50), footer readable. Regenerate all 4 via `python scripts/generate-gentle-weekly-reset-pins.py`.

### 1.2 Print PDFs (2) — 15 pages each

| File | Path | Size (B) | Page size (pt) | Margins |
|---|---|---|---|---|
| A4 | `products/gentle-weekly-reset/print/gentle-weekly-reset-a4.pdf` | 64,029 | 595.28 × 841.89 | 52 pt |
| Letter | `products/gentle-weekly-reset/print/gentle-weekly-reset-letter.pdf` | 61,854 | 612 × 792 | 52 pt |

Both: 15 pages, fonts Helvetica/Times (pdf-lib standard, no embedding issues), undated, cover note "15 pages". Print on real paper to check clipping, font render, margin safety. Regenerate via `node scripts/generate-gentle-weekly-reset.mjs`.

### 1.3 Mockups (3) — 1184 × 880 px, RGB, 4:3

| # | Full PNG | Web JPG | Size (PNG B) | Used in |
|---|---|---|---|---|
| 1 | `products/gentle-weekly-reset/mockups/mockup-1-fridge.png` | `mockups/mockup-1-fridge-web.jpg` | 1,805,360 | Pin 1 |
| 2 | `products/gentle-weekly-reset/mockups/mockup-2-flatlay.png` | `mockups/mockup-2-flatlay-web.jpg` | 2,249,825 | Pins 2, 4 |
| 3 | `products/gentle-weekly-reset/mockups/mockup-3-living.png` | `mockups/mockup-3-living-web.jpg` | 2,294,938 | Pin 3 |

Digital composites (not photos of real printed pages). Check photo clarity, shadow, legible content, no glare/clipping. Mockup-2 reused for pins 2 and 4 — verify once.

### 1.4 Storefront image

- `public/images/gentle-weekly-reset.jpg` — 1184 × 880 px, RGB, 74,740 B. Used as product card image on storefront.

### 1.5 Listing copy variants

| File | Purpose |
|---|---|
| `products/gentle-weekly-reset/LISTING_DRAFT.md` | Title, description, 13 tags, FAQ, delivery, specs (106-char title, 153-char meta) |
| `products/gentle-weekly-reset/LISTING_COPY_PACK.md` | Final-draft copy pack + 10-item mockup check list |
| `products/gentle-weekly-reset/SEO.md` | Audited SEO: title 106 chars, 13 tags ≤20 chars, meta 153 chars |
| `products/gentle-weekly-reset/pins-ready.json` | 4 ready pin entries (not merged into pins.json) |
| `products/gentle-weekly-reset/SOCIAL_LAUNCH_POSTS.md` | Social launch posts for 4 pins, TikTok, Instagram |

Title: **The Gentle Weekly Reset Kit — 15-Page Printable Home Reset System | A4 + US Letter | Undated**
Subtitle: *One room a day. Twenty minutes. A calm house, without the overwhelm.*
SEO title: `Gentle Weekly Reset Printable | 15-Page Cleaning Checklist by Room | A4 + US Letter Undated Home Reset Kit`
Meta description: `One room a day, 20 min. Fridge-friendly weekly reset: morning/evening checklists, 5 room resets, guests-coming reset, brain dump, tracker. A4+Letter PDF.` (153 chars)
Tags (13): weekly reset, cleaning checklist, room by room, home reset, fridge plan, undated planner, 20 minute clean, evening reset, morning reset, cleaning routine, home organization, printable pdf, guests coming

---

## 2. Pricing — exact options with margin maths

### 2.1 Current draft prices (baseline)

| Field | Value | Code location |
|---|---|---|
| Digital price | $12.00 | `priceUsdCents: 1200` |
| Compare-at | $18.00 | `compareAtUsdCents: 1800` |
| Compare-at discount | 33% off (12/18) | Verified |
| Print addon | $14.00 | `printAddonUsdCents: 1400` |
| Total with print | $26.00 | digital + print addon |
| Page count | 15 | `pageCount: 15` |

### 2.2 Margin maths (USD)

| Line | Amount |
|---|---|
| Digital sale price | $12.00 |
| Compare-at anchor | $18.00 |
| Discount shown | 33% off |
| Print addon (spiral-bound + PDF) | $14.00 |
| Digital + print total | $26.00 |
| Per-page value (digital) | $0.80/page ($12 ÷ 15 pages) |
| Per-page value (print total) | $1.73/page ($26 ÷ 15 pages) |

### 2.3 Price test variants (unapproved, post-launch only)

| Test | Digital | Compare-at | Discount | Print addon | Total w/ print |
|---|---|---|---|---|---|
| Baseline (current) | $12.00 | $18.00 | 33% off | $14.00 | $26.00 |
| Test A — lower entry | $10.00 | $15.00 | 33% off | $12.00 | $22.00 |
| Test B — higher anchor | $14.00 | $21.00 | 33% off | $16.00 | $30.00 |
| Test C — higher compare-at | $12.00 | $24.00 | 50% off | $14.00 | $26.00 |
| Test D — print push | $12.00 | $18.00 | 33% off | $12.00 | $24.00 |
| Test E — bundle teaser | TBD | TBD | TBD | TBD | TBD (needs ADHD variant) |

Full test design, kill criteria, and rules: `PRICING_TEST_MATRIX.md`, `VIRAL_ANGLES_PRICING.md`.

### 2.4 Pricing rationale

- $12 sits above Daily Focus ($9) and Habit ($12), below Home Systems ($16). High enough to signal quality, low enough for impulse Pinterest → store buy.
- Compare-at $18 reads as a deal (33% off) without looking like a freebie wall.
- Print addon $14 fits fridge-page printing + spiral binding.
- Trial at $12 for 30 days, then test $14 if conversion > 3%.

---

## 3. Footer-text risk note

The pin footer text renders at 20–22 px source, which scales to ~6.0–6.6 px at Pinterest phone width (~300 px). This may be hard to read on a phone.

| Pair | Ratio | WCAG AA (4.5) | WCAG AAA (7.0) |
|---|---|---|---|
| INK (32,30,28) on CREAM (244,241,234) | 14.73:1 | pass | pass |
| MUTED (92,88,84) on CREAM | 6.25:1 | pass | fail |
| ACCENT (150,90,50) on CREAM | 4.89:1 | pass (borderline) | fail |
| Footer rule (210,205,195) on CREAM | 1.40:1 | n/a (decorative) | n/a |

Text size at Pinterest phone scale (~300 px wide, 0.30×):

| Element | Source size | Scaled size | Risk |
|---|---|---|---|
| Label (uppercase, accent) | 26 px | ~7.8 px | borderline small |
| Headline (serif) | 62 px | ~18.6 px | fine |
| Subtitle (sans) | 24 px | ~7.2 px | small, acceptable |
| Footer (sans) | 20–22 px | ~6.0–6.6 px | very small; may be unreadable on phone |

**No redesign was made.** Accept as-is (passes WCAG AA) or request a redesign (bump footer to 26 px+, darken accent to AAA). Redesign needs explicit approval and is not justified by evidence (no failure). See `VISUAL_QA_PACK.md` §6.

---

## 4. Numbered approve / reject checklist (answer in one reply)

Answer each as **Yes / No / Change**:

1. **PDFs on real paper** — Do both A4 and Letter PDFs print cleanly on a home printer (no clipping, fonts render, 52 pt margins safe)? Yes / No / Change
2. **Pin PNGs** — Do the 4 pins look on-brand and legible on a phone (especially footer text at ~6 px scaled)? Yes / No / Change
3. **Mockups** — Do the 3 composite mockups look credible as product photos (mockup-2 reused for pins 2 and 4)? Yes / No / Change
4. **Listing copy** — Approve title, description, 13 tags, FAQ, delivery, and specs in `LISTING_DRAFT.md`? Yes / No / Change
5. **Pricing** — Approve $12 digital / $18 compare-at / $14 print addon? Yes / No / Change (or pick a test from `PRICING_TEST_MATRIX.md`)
6. **Footer-text risk** — Accept the small footer text as-is, or request a redesign (bump footer to 26 px+ and/or darken accent to AAA)? Accept / Redesign
7. **Variant 2 (ADHD-Friendly Edition)** — Approve the unapproved plan in `SECOND_VARIANT_PLAN.md` and `VARIANT2_PAGE_LIST.md`? Yes / No / Defer
8. **Launch** — On approval of items 1–5, flip `draft: true` → removed, DB `active = 0` → `1`, merge pins + dropdown + PRODUCT_BOARDS, then `npm run deploy` + seed pins? Yes / No

---

## 5. Post-approval launch sequence (NOT executed — for reference only)

**Status: NOT executed.** All steps below are listed for transparency. None has been performed. Secrets are referenced by NAME only; values are not stored in repo.

### 5.1 Secrets required (set by NAME only, values by Aviv)

| Secret name | Purpose | Where used |
|---|---|---|
| `PAYPAL_CLIENT_ID` | PayPal OAuth client ID (live) | PayPal Orders v2 checkout |
| `PAYPAL_CLIENT_SECRET` | PayPal OAuth client secret (live) | PayPal Orders v2 checkout |
| `RESEND_API_KEY` | Email delivery for order receipts | Order confirmation emails |

Additional secrets already referenced in code (not required for this launch but needed for full feature set): `PINTEREST_CLIENT_ID`, `PINTEREST_CLIENT_SECRET`, `PINTEREST_ACCESS_TOKEN`, `ADMIN_SECRET`, `DOWNLOAD_SECRET`.

### 5.2 Gentle Kit launch flip steps (NOT executed)

On approval of checklist items 1–5:

(a) Remove `draft: true` from the gentle-weekly-reset entry in `src/services/catalog.ts`
(b) `UPDATE products SET active=1 WHERE slug='gentle-weekly-reset'` (D1 database)
(c) Add `'gentle-weekly-reset'` to `PRODUCT_BOARDS` in `src/services/pinterest.ts`
(d) Merge the 4 pins from `pins-ready.json` into `public/pins/pins.json`
(e) Add `<option value="gentle-weekly-reset">The Gentle Weekly Reset Kit</option>` to the AI Studio dropdown in `public/index.html`
(f) `npm run deploy`
(g) Seed pins via `seedPinterestQueue`

None of (a)–(g) has been performed.

### 5.3 Migration 0007 (marketing drafts) — remote apply (NOT executed)

- Migration file: `migrations/0007_marketing_drafts_and_tracking.sql` (additive, uses IF NOT EXISTS)
- Local D1: already applied (local only)
- Remote apply: `npm run db:migrate:remote` (requires Aviv approval; not run)
- No marketing drafts have been published or sent. All generated rows default to `status = 'draft'`.

### 5.4 PayPal E2E verification (NOT executed)

- Set `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET` by name (live creds) in the environment
- Run sandbox E2E test per `docs/PAYPAL_E2E_VERIFICATION.md`
- Verify `/api/health` returns `paypalConfigured: true`
- No real charges until Aviv approves

### 5.5 Email delivery setup (NOT executed)

- Set `RESEND_API_KEY` by name
- Configure order receipt email template
- Test end-to-end with demo checkout (no real money)

---

## 6. Guardrails (unchanged)

- `draft: true` stays in `src/services/catalog.ts` until launch approval.
- `active = 0` stays in the DB migration until launch approval.
- Pins stay out of `public/pins/pins.json` and `public/index.html` until launch approval.
- No commit, push, deploy, publish, upload, listing activation, price change, or spend.
- Secrets: env var names only; no values stored in repo.
- Marketing queue creates drafts only (never publishes/sends). Weekly cron guarded by `draftOnly: true`.

---

## 7. Automated check summary

- PDF page count: 15 / 15 ✓ (both files)
- PDF page sizes: A4 595.28×841.89, Letter 612×792 ✓
- PNG dimensions: 4 pins 1000×1500, 3 mockups 1184×880, storefront 1184×880 ✓
- Title 106 ≤ 140 ✓; 13 tags all ≤ 20 chars ✓; meta 153 ≤ 160 ✓
- Price consistency $12/$18/$14 ✓; page count 15 ✓
- Placeholder/lorem scan: none ✓
- Isolation: `draft: true` ✓, `active = 0` ✓, pins not in `pins.json` ✓, not in `index.html` ✓, PRODUCT_BOARDS no gentle entry ✓
- `npm run typecheck`: 0 errors ✓
- `npm run dry-run`: 62 assets, 1154.88 KiB, no deploy ✓
- Pin alt text added to `pins-ready.json` ✓
- Regression test: 18/18 pass ✓
- Marketing queue: guard-check endpoint throws when draftOnly false ✓
- Admin rejects `status=published` ✓

---

## 8. Git state (proof)

- Branch: `main`
- HEAD: `03846bd` (local, no push)
- Working tree: clean
- No commits, pushes, deploys, publishes, or spend performed during this pack's creation.

**No commit, push, deploy, publish, or spend performed.**
