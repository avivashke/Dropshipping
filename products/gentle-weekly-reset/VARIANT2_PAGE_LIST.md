# Second Variant Page List — UNAPPROVED (do not build yet)

**STATUS: UNAPPROVED.** Plan only. No code, PDFs, mockups, pins, or listings created. Nothing live, published, or spent. Awaiting Aviv's explicit approval.

**Variant:** The Gentle Weekly Reset Kit — ADHD-Friendly Edition (working title).
**Base:** The Gentle Weekly Reset Kit (15 pages, `reset` renderer in `src/services/pdf/products.ts`).
**Reuse:** sheet.ts engine (A4/Letter, 52pt margins, standard fonts). Modify content only, not the layout engine.
**Estimated page count:** 15 (same structure as base).

## Page-by-page (15 pages, both A4 and Letter)

| # | Page title (ADHD edition) | Base page it replaces | Content change |
|---|---|---|---|
| 1 | Cover — "ADHD-Friendly Edition" | Cover | Retitle: "The Gentle Weekly Reset Kit — ADHD-Friendly Edition". Subtitle: "5 minutes. One step. Stop when you need to." Bullets rewritten for micro-steps. Note: "Undated · A4 + US Letter · 15 pages". |
| 2 | How to use — micro-resets | How to use (20-min rule) | Replace 20-minute rule with "5-minute micro-resets + permission to stop". 5 steps, each <=1 line. Closing: "Stopping is not failing; it is the plan." |
| 3 | Fridge weekly reset (one micro-task per day) | Fridge weekly reset | Mon-Sun stays. Each day shows ONE micro-task (not a zone). Add "stop here is fine" line per row. |
| 4 | Morning reset (3 steps) | Morning reset | 3 steps max, each <=1 line. Remove 7-item list. Add visual timer cue ("set 3-min timer"). |
| 5 | Evening reset (3 steps) | Evening reset | 3 steps max. Add "phone on charge outside the bed" retained. Add "good enough tonight" line. |
| 6 | Kitchen micro-reset (5 one-minute steps) | Kitchen reset | Split the 6 items into 5 one-minute micro-steps. Add "stop here is fine" line. |
| 7 | Bathroom micro-reset (5 one-minute steps) | Bathroom reset | Same split. |
| 8 | Living micro-reset (5 one-minute steps) | Living reset | Same split. |
| 9 | Bedroom micro-reset (5 one-minute steps) | Bedroom reset | Same split. |
| 10 | Entrance micro-reset (5 one-minute steps) | Entrance reset | Same split. |
| 11 | 5-minute emergency reset (guests) | 10-minute guests reset | Keep 10-minute version + add 5-minute emergency fallback (bathroom + surfaces + air only). |
| 12 | Brain dump | Brain dump | Unchanged (lines + "three things that must happen"). |
| 13 | 12-week reset tracker | 12-week tracker | Unchanged (dots + "weeks marked"). |
| 14 | Reward + reset (replaces monthly deep zone) | Monthly deep zone | New page: celebrate a marked week, then pick ONE deep zone. No 12-row month table. |
| 15 | Notes (dot grid) | Notes | Unchanged. |

## Renderer notes (when approved)
- Add a new PdfKind `reset-adhd` OR a content-override flag on `reset`. Simplest: duplicate `resetPages` as `resetAdhdPages` and add `RENDERERS['reset-adhd']`, plus catalog entry `pdf: 'reset-adhd'`. Alternatively, parameterize `resetPages(s, variant)`.
- Cover bullets for ADHD edition:
  - "Fridge plan: one micro-task per day"
  - "Morning + evening: 3 steps each"
  - "Five room micro-resets (5 min each)"
  - "5-minute emergency reset for guests"
  - "Brain dump, 12-week tracker, reward page"
- Keep all page chrome identical (header, footer, margins, fonts) so brand stays consistent.
- No new layout primitives needed; reuse checks/field/box/lines/dots.

## What is NOT done
- No code written. No PDFs. No files beyond this plan. No DB changes. No deploy/publish/spend/contact.