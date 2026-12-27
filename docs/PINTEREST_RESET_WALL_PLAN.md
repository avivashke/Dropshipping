# Pinterest Plan — The Reset Wall (staged, ready to unlock)

## Connection state (27 Dec 2026)
- Pinterest integration code is complete in the Worker: OAuth connect
  (`/api/admin/pinterest/connect-url` → Pinterest consent → callback stores
  tokens in D1), token refresh, board auto-creation, queue seeder, and a
  3×/day cron publisher (`publishNextQueuedPin`, 11:00/16:00/21:00 UTC).
- **Missing (owner step, ~10 min, one sign-in):** a Pinterest developer app.
  Create it at https://developers.pinterest.com/apps/ with:
  - App name: Quietfold
  - Redirect URI: `https://quietfold.org/api/pinterest/callback`
  - Scopes: boards:read, boards:write, pins:read, pins:write, user_accounts:read
- Then, in order:
  1. `npx wrangler secret put PINTEREST_CLIENT_ID` and
     `npx wrangler secret put PINTEREST_CLIENT_SECRET` (values from the app).
  2. Open https://quietfold.org/admin → Pinterest Auto-Marketing →
     "Connect Pinterest (OAuth)" → approve. Boards + queue seed automatically.
- Until then the cron publisher safely no-ops (no token → skip) and **no pin
  is posted**. Queue rows seeded before this plan are cleared by migration
  0008; the queue re-seeds from `public/pins/pins.json`.

## Queue (public/pins/pins.json — 18 pins)
- 14 Reset Wall pins: designs 01–06 × 2 copy angles each (artwork-led +
  room/gift-led), plus the set-of-3 and framed pins.
- Links: designs 01–03 → their quietfold.org product pages; designs 04–06 →
  https://quietfold.org/#shop until those products are activated (then swap
  to /product/ links); set/framed → their product pages.
- 4 Gentle Weekly Reset pins kept (live product), links canonicalised.
- All pin images are 1536×2304 (2:3) at quietfold.org/pins/reset-wall-NN.png.

## Boards (auto-created from PRODUCT_BOARDS in src/services/pinterest.ts)
- "The Reset Wall — Calm Wall Art" (designs 01–06)
- "Gallery Wall Sets — The Reset Wall" (set of 3)
- "Framed Prints — The Reset Wall" (framed)
- Existing planner boards stay (Weekly Reset, Daily Focus, etc.)

## Cadence & method (from the 27 Dec verification report)
- 1–2 FRESH pins/day beats volume reposting; the built-in cron posts up to
  3/day from the queue — after the first 18 seeded pins, add 2 new pins/week
  (new room angles, process video pins, set carousels) rather than re-seeding.
- Formats: standard 1000×1500 (we ship 1536×2304), idea/process video pins
  for the top 3 designs, carousel for the set-of-3.
- Keywords (first 2–3 lines of every description): calm wall art, minimalist
  poster print, neutral wall art, sage green decor, slow living home, serif
  typography print, gallery wall set, framed quote print, warm minimalism,
  scandi calm corner.
- 30-day starter: days 1–14 publish the 14 Reset Wall pins (1/day via cron
  throttle), days 15–30 alternate set/framed/planner pins + 4 fresh
  lifestyle-angle pins; review outbound clicks in Pinterest Analytics at
  day 30 before scaling.

## Activation checklist for designs 04–06 (ties the whole line together)
1. Deploy includes public/images/reset-wall-04..06.png (staged — binary files
   ship with the next full repo push; the text/config deploy does not carry
   binaries through the GitHub snapshot-push tool).
2. Run scripts/printful-sync-reset-wall.mjs --apply (needs a usable Printful
   API token) → sync products for posters 04–06, framed 02–06, canvas 01–06.
3. Flip products active: UPDATE products SET active=1 WHERE slug IN
   ('reset-wall-04','reset-wall-05','reset-wall-06').
4. Update pins.json links for 04–06 to /product/ URLs and re-seed
   (delete those queue rows first — pin_key is stable per pin).
