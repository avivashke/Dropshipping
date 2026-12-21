# Listing Copy Pack — Final Draft (DRAFT, not published)

**Status:** Draft only. Not published. Slug `gentle-weekly-reset`. Prices: $12.00 / $18.00 / $14.00.
**Companion files:** `LISTING_DRAFT.md` (full listing), `SEO.md` (audited SEO), `HOOK_VARIANTS.md` (10 hooks), `SOCIAL_LAUNCH_POSTS.md` (posts).
**Purpose:** One consolidated, paste-ready copy pack for the final listing, plus the mockup check list.

---

## 1. Final title (Etsy + storefront)

`Gentle Weekly Reset Printable | 15-Page Cleaning Checklist by Room | A4 + US Letter Undated Home Reset Kit`

- Length: 106 chars (Etsy max 140). No change from SEO audit.
- Subtitle (store card / Etsy secondary): `One room a day. Twenty minutes. A calm house, without the overwhelm.`

## 2. Final description (store / Etsy, copy-ready)

> A calm house in 20 minutes a day — without the Saturday meltdown.
> The Gentle Weekly Reset Kit turns "my house is a mess" into one room a day, one timer, one ticked box.
>
> Print the fridge page, pin it up, and follow the zone plan Mon–Sun. Morning + evening 5-minute resets keep mess from becoming a project. Five room-by-room 20-minute resets (kitchen, bathroom, living, bedroom, entrance) do the heavy lifting — and the 10-minute guests-are-coming page saves you for the knock at the door.
>
> 15 pages, undated forever. Print at home on A4 or US Letter, or use in Goodnotes. No subscription, no app, no shame — just paper that works.

## 3. What's inside (15 pages, final order)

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

## 4. Final tags (13, all <= 20 chars, Etsy paste-ready)

`weekly reset, cleaning checklist, room by room, home reset, fridge plan, undated planner, 20 minute clean, evening reset, morning reset, cleaning routine, home organization, printable pdf, guests coming`

Count: 13 (Etsy max). Each tag <= 20 chars. Verified in SEO.md.

## 5. Final meta description (storefront, 153 chars)

`One room a day, 20 min. Fridge-friendly weekly reset: morning/evening checklists, 5 room resets, guests-coming reset, brain dump, tracker. A4+Letter PDF.`

## 6. Long-tail keywords (free text, storefront/SEO)

weekly reset printable, cleaning schedule by room, fridge organization, home reset checklist, undated cleaning planner, 20 minute reset, evening routine printable, morning reset, guests coming reset

## 7. FAQ (final)

- Q: What sizes? A: A4 + US Letter, print at 100% (no scaling).
- Q: Is it dated? A: No, undated. Print forever.
- Q: Goodnotes? A: Yes, import the PDF.
- Q: Refund? A: 30-day Quietfold guarantee.
- Q: Personal use? A: Yes. Not for resale or redistribution. Quietfold footer on every page.
- Q: Print addon? A: Spiral-bound via regional hubs, $14 on top of the $12 digital.

## 8. Delivery format

- Instant PDF via Cloudflare (`buildPdf` → `pdf-lib`): `quietfold-gentle-weekly-reset-a4.pdf` + `...-letter.pdf`.
- Print addon: spiral-bound via existing regional hubs (`printAddonUsdCents` = 1400 cents).
- Personal use licence. Quietfold footer on every page.

## 9. Technical specs

- Page size: A4 595.28×841.89 pt + Letter 612×792 pt.
- Margins: 52 pt (~0.72") safe for home printers. No bleed needed for home print; print shop use "fit", not borderless.
- Fonts: Helvetica / Times (pdf-lib standard, no embedding issues).
- Files: `print/gentle-weekly-reset-a4.pdf` (64,029 B), `print/gentle-weekly-reset-letter.pdf` (61,854 B).
- Source: `source/layout.html`, `source/data.json`.

## 10. Price block (final, unapproved)

- Digital: $12.00 (`priceUsdCents: 1200`)
- Compare-at: $18.00 (`compareAtUsdCents: 1800`) → 33% off
- Print addon: $14.00 (`printAddonUsdCents: 1400`)
- Total with print: $26.00
- Currency handling: `convertUsdCents` for other currencies. No change without approval.

---

## 11. Mockup check list (what Aviv must visually check)

### 11.1 Mockup files (exact)

| # | File (full) | Web file | Size | Used in |
|---|---|---|---|---|
| 1 | `mockups/mockup-1-fridge.png` | `mockups/mockup-1-fridge-web.jpg` | 1184×880 RGB | Pin 1 (fridge page on a real fridge) |
| 2 | `mockups/mockup-2-flatlay.png` | `mockups/mockup-2-flatlay-web.jpg` | 1184×880 RGB | Pin 2 (kitchen reset) and Pin 4 (morning+evening) |
| 3 | `mockups/mockup-3-living.png` | `mockups/mockup-3-living-web.jpg` | 1184×880 RGB | Pin 3 (guests coming) |

- All three PNGs are 1184×880 RGB (4:3). Web JPGs are the compressed versions for web display.
- Pin images (1000×1500 PNG) that embed these mockups: `public/pins/gentle-weekly-reset-1.png` … `-4.png`.

### 11.2 Pin images (exact, order of boards)

| Pin | File | Size | Board | Mockup used | Headline |
|---|---|---|---|---|---|
| 1 | `public/pins/gentle-weekly-reset-1.png` | 624,967 B | WEEKLY RESET | mockup-1 (fridge) | "One room a day. Twenty minutes." |
| 2 | `public/pins/gentle-weekly-reset-2.png` | 849,771 B | PRINTABLE CLEANING SCHEDULE | mockup-2 (flatlay) | "A 20-minute kitchen reset." |
| 3 | `public/pins/gentle-weekly-reset-3.png` | 823,662 B | HOME RESET | mockup-3 (living) | "Guests coming? Ten-minute reset." |
| 4 | `public/pins/gentle-weekly-reset-4.png` | 851,640 B | EVENING RESET | mockup-2 (flatlay) | "Morning + evening reset. Five minutes each." |

All four: 1000×1500 px, PNG, RGB. Generator: `scripts/generate-gentle-weekly-reset-pins.py`.

### 11.3 What Aviv must visually check on a real device

Check these on a phone (Pinterest feed ~300 px wide) and on a desktop browser:

1. **Pin text legibility at small size.** Headline (serif 62 pt) and subtitle (sans 24 pt) must read clearly when the 1000×1500 pin is scaled to ~300 px wide. If any line wraps awkwardly or is too small, regenerate.
2. **Mockup photo clarity.** The embedded mockup (820 px wide inside the pin) must not look blurry or over-compressed. Check corners of the rounded frame for jagged edges.
3. **Brand look.** Cream background (244,241,234), ink text (32,30,28), accent (150,90,50). Calm, quiet, not loud. Serif headline + sans body. Must match Quietfold look.
4. **Fridge mockup (Pin 1).** The fridge page must look like a real printed page stuck on a real fridge. Check: page not cut off, text readable, no glare that hides content.
5. **Flatlay mockup (Pins 2 and 4).** Printed page on a surface must look crisp. Check paper texture, shadow, and that the page content is legible.
6. **Living mockup (Pin 3).** Lifestyle context must not be cluttered. The reset page should be the focus, not the room.
7. **Footer.** "quietfold.co" (left) and "Instant PDF · A4 + US Letter" (right) must be readable and not cramped against the bottom edge.
8. **No typos.** Read every word in all four pins: label, headline, subtitle, footer.
9. **Color on a real screen.** Check on at least two devices (phone + laptop) for color shift in the cream/accent tones.
10. **Mockup order in listing.** If mockups are shown in an Etsy/store gallery, order: fridge → flatlay → living (matches pins 1, 2, 3). Web JPGs for fast load; PNGs only if full quality needed.

### 11.4 What is NOT approved yet

- No mockup has been photographed on real paper yet (mockups are digital composites).
- No pin has been posted.
- No listing is live.
- Nothing is published, deployed, or spent.

---

## 12. Sign-off

- [ ] Aviv approves title + description + tags + FAQ + price.
- [ ] Aviv approves mockups on a real device (section 11.3).
- [ ] Aviv approves pin PNGs on a real device (section 11.3).
- [ ] Aviv approves PDFs on real paper (A4 + Letter).
- Only after all four: run launch-flip steps in `APPROVAL_PACK.md` §5.

**No commit, push, deploy, publish, or spend performed.**
