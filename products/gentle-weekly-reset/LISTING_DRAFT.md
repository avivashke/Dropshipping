# The Gentle Weekly Reset Kit — Complete Listing Draft (DRAFT, not published)

**Status:** Draft · Not published · Slug: `gentle-weekly-reset` · Category: `home`
**DB:** `migrations/0005_gentle_weekly_reset_draft.sql` inserts `active = 0`
**Code:** `src/services/catalog.ts` (draft:true) · `src/services/pdf/products.ts` (reset renderer) · `src/routes/store.ts` filters drafts from `/api/catalog` · `priceCart` skips drafts

## 1. Chosen concept — why this one wins for Quietfold
You asked for a single viral printable. I chose **The Gentle Weekly Reset Kit** over budget / meal / habit concepts because:

- It builds directly on your two best signals: Pinterest search growth for "cleaning list by room", "weekly reset aesthetic", and "fridge organization" (see Research).
- It is fridge-displayable, pin-able, and before/after-able — the three share mechanics that drive viral printables.
- It fits Quietfold brand perfectly: calm, undated, paper-first, no shame, 20-minute rule.
- It upsells your existing Home Systems Binder + Weekly Reset Planner instead of cannibalising them (buy 2+ = automatic 15% bundle discount in the store).

## 2. Title (main + subtitle)
**The Gentle Weekly Reset Kit — 15-Page Printable Home Reset System | A4 + US Letter | Undated**

Subtitle for Etsy / store card: *One room a day. Twenty minutes. A calm house, without the overwhelm.*

## 3. Price + rationale
- **Digital: $12** · Compare-at: **$18** (33% off launch anchor)
- **Print addon: $14** (spiral-bound + PDF, matches your $12–16 print addon band)
- **Why $12:** Sits above Daily Focus ($9) and Habit ($12), below Home Systems ($16). High enough to signal quality + support, low enough for impulse Pinterest → Etsy impulse buy. With compare-at $18 it reads as a deal, but not so cheap it looks like a freebie wall. Trial at $12 for 30 days, then test $14 if conversion > 3%.

## 4. Description (store / Etsy copy-ready)
> A calm house in 20 minutes a day — without the Saturday meltdown.
> The Gentle Weekly Reset Kit turns "my house is a mess" into one room a day, one timer, one ticked box.
>
> Print the fridge page, pin it up, and follow the zone plan Mon–Sun. Morning + evening 5-minute resets keep mess from becoming a project. Five room-by-room 20-minute resets (kitchen, bathroom, living, bedroom, entrance) do the heavy lifting — and the 10-minute guests-are-coming page saves you for the knock at the door.
>
> 15 pages, undated forever. Print at home on A4 or US Letter, or use in Goodnotes. No subscription, no app, no shame — just paper that works.

## 5. What's inside (15 pages)
1. Cover
2. How to use — the 20-minute rule
3. Fridge weekly reset (Mon–Sun zone plan)
4. Morning reset (5 min)
5. Evening reset (5 min)
6. Kitchen reset (20 min)
7. Bathroom reset (20 min)
8. Living reset (20 min)
9. Bedroom reset (20 min)
10. Entrance reset (20 min)
11. 10-minute guests-are-coming reset
12. Brain dump
13. 12-week reset tracker
14. Monthly deep zone (one deep zone a month)
15. Notes (dot grid)

## 6. Tags / SEO (13 max for Etsy, each tag <=20 chars)
weekly reset, cleaning checklist, room by room, home reset, fridge plan, undated planner, 20 minute clean, evening reset, morning reset, cleaning routine, home organization, printable pdf, guests coming

SEO title: `Gentle Weekly Reset Printable | 15-Page Cleaning Checklist by Room | A4 + US Letter Undated Home Reset Kit`
Meta description: `One room a day, 20 min. Fridge-friendly weekly reset: morning/evening checklists, 5 room resets, guests-coming reset, brain dump, tracker. A4+Letter PDF.`

Keywords: weekly reset printable, cleaning schedule by room, fridge organization, home reset checklist, undated cleaning planner, 20 minute reset, evening routine printable, morning reset, guests coming reset

FAQ:
- Q: What sizes? A: A4 + US Letter, print at 100%.
- Q: Is it dated? A: No, undated, print forever.
- Q: Goodnotes? A: Yes, import PDF.
- Q: Refund? A: 30-day Quietfold guarantee.

## 7. Delivery format
- Instant PDF via Cloudflare (`buildPdf` → `pdf-lib`): `quietfold-gentle-weekly-reset-a4.pdf` + `...-letter.pdf`
- Print addon: spiral-bound via existing regional hubs (uses `printAddonUsdCents`).
- Personal use licence; not for resale/redistribution. Quietfold footer on every page.

## 8. Technical specs
- Page size A4 595.28×841.89 pt + Letter 612×792 pt, margins 52 pt (~0.72") safe for home printers, no bleed needed for home print; print shop: use "fit" not borderless.
- Fonts: Helvetica / Times (pdf-lib standard, no embedding issues).
- Files in this folder: `print/gentle-weekly-reset-a4.pdf`, `print/gentle-weekly-reset-letter.pdf`, `source/` (layout HTML + data JSON), `mockups/` (PNGs), `SOCIAL_LAUNCH_POSTS.md`.

## 9. Launch checklist (remains)
- [ ] Review PDFs visually (open both in reader)
- [ ] Regenerate mockups with real filled-in page (photograph printed page)
- [ ] Set `active=1` in D1 (migration flip) OR remove `draft:true` + redeploy
- [ ] Add 4 Pinterest pins for this slug to `public/pins/pins.json`
- [ ] Add product to AI Studio dropdown in `public/index.html`
- [ ] Test demo checkout (PayPal not configured = demo mode, verify PDF download contains 15 pages)
- [ ] Do NOT publish until you approve copy + mockups.
