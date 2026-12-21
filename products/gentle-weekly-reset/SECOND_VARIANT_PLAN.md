# Second Variant Plan — UNAPPROVED (do not build yet)

**STATUS: UNAPPROVED.** This is a plan only. No code, PDFs, mockups, pins, or listings have been created. Nothing here is live, published, or spent. Awaiting Aviv's explicit approval before any work starts.

## 1. Variant name
**The Gentle Weekly Reset Kit — ADHD-Friendly Edition** (working title; final name TBD on approval).

## 2. Audience
Adults (especially parents and neurodivergent adults) who freeze on big cleaning tasks and need tiny, shame-free, single-step instructions. Overlaps with the base kit's "ADHD-friendly routines" goodFor segment but is tuned for executive dysfunction: shorter steps, visual timers, body-doubling cues, "done is better than perfect" framing, no 20-minute blocks.

## 3. Page changes (reuse existing `reset` renderer in `src/services/pdf/products.ts`)
Reuse the sheet.ts engine (A4/Letter, 52pt margins, standard fonts). Modify only content, not layout engine:
- Cover: retitled "ADHD-Friendly Edition", "5 minutes. One step. Stop when you need to."
- How to use: replace 20-minute rule with "5-minute micro-resets + permission to stop".
- Fridge weekly reset: Mon-Sun stays, but each day shows ONE micro-task (not a zone).
- Morning reset: 3 steps max, each <= 1 line.
- Evening reset: 3 steps max.
- Room resets: keep kitchen/bathroom/living/bedroom/entrance but split each into 5 one-minute micro-steps with a "stop here is fine" line.
- Guests-coming reset: keep 10-minute version, add "5-minute emergency" fallback.
- Brain dump: unchanged.
- 12-week tracker: unchanged.
- Monthly deep zone: replaced with "Reward + reset" page (celebrate, then one deep zone).
- Notes (dot grid): unchanged.
Estimated page count: 15 (same as base) — reuses 15-page structure.

## 4. Pricing rationale vs base ($12 / $18 / $14)
- Digital: $10 (vs $12) — lower barrier for a niche audience; reuse keeps cost low.
- Compare-at: $15 (vs $18) — ~33% off anchor, consistent with base ratio.
- Print addon: $12 (vs $14) — matches the lower digital tier and the $12-16 band floor.
Rationale: same value proposition, narrower audience, lower price to reduce friction and test demand; can raise to $12 if conversion > 4%.

## 5. Assets needed (NOT created yet)
- PDFs: A4 + Letter, 15 pages each (regenerate via a new renderer branch or content override).
- Mockups: 3 photos (reuse shoot style, new cover text).
- Pin images: 4 PNGs at 1000x1500 (reuse generator script with new copy).
- Listing draft + SEO pack (reuse SEO.md structure).
- Storefront image: 1 JPG.
- Catalog entry: new slug `gentle-weekly-reset-adhd` (or `gentle-reset-adhd`), draft:true, active=0.
- Migration: new `0006_...sql` with active=0.

## 6. Effort estimate
- Content + renderer changes: 0.5-1 day.
- PDF generation + QA: 0.5 day.
- Mockups + pins: 0.5 day (photo shoot not included).
- Listing + SEO: 0.25 day.
Total: ~2 days of work after approval. No spend required (reuses existing tooling).

## 7. Prep files (unapproved, plan only)
- `products/gentle-weekly-reset/VARIANT2_PAGE_LIST.md` — 15-page page list for the ADHD edition.
- `products/gentle-weekly-reset/HOOK_VARIANTS.md` — 10 hook/title variants (V1-V10).
- `products/gentle-weekly-reset/PRICING_TEST_MATRIX.md` — pricing test matrix (baseline $12/$18/$14 + Tests A-E).

## 8. What is NOT done
- No code written. No PDFs generated. No DB changes. No deploy/publish/spend/contact. Only plan + prep files exist.