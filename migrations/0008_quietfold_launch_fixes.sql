-- 0008_quietfold_launch_fixes.sql
-- Launch-honesty + Reset Wall completion pass (27 Dec 2026).
-- 1) Remove the fabricated seed rows from the public activity feed.
--    The feed must only ever show real orders (checkout inserts its own rows).
DELETE FROM activity_feed
WHERE id IN ('act_01', 'act_02', 'act_03', 'act_04', 'act_05', 'act_06', 'act_07', 'act_08');

-- 2) Pinterest queue: drop every un-posted row so the queue re-seeds from the
--    rebuilt pins.json (Reset Wall line, canonical quietfold.org links).
--    Posted rows (none at time of writing) keep their history, with links
--    rewritten to the canonical domain.
DELETE FROM pinterest_queue WHERE status != 'posted';
UPDATE pinterest_queue
SET link_url = REPLACE(link_url, 'https://quietfold.avivashke95.workers.dev', 'https://quietfold.org')
WHERE link_url LIKE '%avivashke95.workers.dev%';

-- 3) Reset Wall products 01-03 / set / framed: real storefront copy
--    (was placeholder text: "Calm wall art poster for The Reset Wall.").
UPDATE products SET
  tagline = 'Calm wall art poster — warm cream, sage & clay.',
  summary = 'A minimalist serif phrase on warm cream, in sage and muted clay tones — the first print in The Reset Wall collection. Printed on demand on matte poster paper and shipped rolled in a protective tube.',
  includes_json = '["Unframed matte poster print, 12×18 in (30×45 cm)","Warm cream background · sage & muted clay palette","Printed on demand in 2–5 business days","Ships rolled in a protective tube — frame not included"]',
  good_for_json = '["Slow living","Calm corners","Fresh starts","Gifts"]',
  updated_at = datetime('now')
WHERE slug = 'reset-wall-01';

UPDATE products SET
  tagline = 'Calm wall art poster — warm cream, sage & clay.',
  summary = 'One calm day at a time. A minimalist serif phrase print on warm cream, in sage and muted clay tones, from The Reset Wall collection. Printed on demand on matte poster paper and shipped rolled in a protective tube.',
  includes_json = '["Unframed matte poster print, 12×18 in (30×45 cm)","Warm cream background · sage & muted clay palette","Printed on demand in 2–5 business days","Ships rolled in a protective tube — frame not included"]',
  good_for_json = '["Slow living","Calm corners","Daily reminders","Gifts"]',
  updated_at = datetime('now')
WHERE slug = 'reset-wall-02';

UPDATE products SET
  tagline = 'Calm wall art poster — warm cream, sage & clay.',
  summary = 'Slow is a direction too. A minimalist serif phrase print on warm cream, in sage and muted clay tones, from The Reset Wall collection. Printed on demand on matte poster paper and shipped rolled in a protective tube.',
  includes_json = '["Unframed matte poster print, 12×18 in (30×45 cm)","Warm cream background · sage & muted clay palette","Printed on demand in 2–5 business days","Ships rolled in a protective tube — frame not included"]',
  good_for_json = '["Slow living","Studios & desks","Daily reminders","Gifts"]',
  updated_at = datetime('now')
WHERE slug = 'reset-wall-03';

UPDATE products SET
  tagline = 'The three original Reset Wall posters, one calm palette.',
  summary = 'The three original Reset Wall posters together: Begin again, gently. / One calm day at a time. / Slow is a direction too. One warm cream, sage and clay palette — an instant, coherent gallery wall. Printed on demand and shipped together.',
  includes_json = '["3 unframed matte posters, 12×18 in (30×45 cm) each","Begin again, gently. · One calm day at a time. · Slow is a direction too.","Printed on demand in 2–5 business days and shipped together","Frames not included"]',
  good_for_json = '["Gallery walls","Living rooms","Gifts"]',
  updated_at = datetime('now')
WHERE slug = 'reset-wall-set';

UPDATE products SET
  tagline = 'Framed and ready to hang — Begin again, gently.',
  summary = 'Begin again, gently. — framed and ready to hang. A black wood-effect frame with the matte poster mounted under it; arrives ready for the wall, no framing errands.',
  includes_json = '["Framed matte poster, 12×18 in (30×45 cm)","Black wood-effect frame — ready to hang","Warm cream background · sage & muted clay palette","Printed, framed and shipped with care"]',
  good_for_json = '["Ready-to-gift","Offices","Calm corners"]',
  updated_at = datetime('now')
WHERE slug = 'reset-wall-framed';

-- 4) Reset Wall designs 04-06: staged storefront products (active = 0).
--    They flip to active = 1 once their images are deployed and the matching
--    Printful sync products exist (see docs/PINTEREST_RESET_WALL_PLAN.md and
--    scripts/printful-sync-reset-wall.mjs). Prices mirror designs 01-03 ($29).
INSERT OR IGNORE INTO products
  (slug, name, tagline, category, kind, price_usd_cents, compare_at_usd_cents, print_addon_usd_cents, page_count, image_url, badge, bestseller, summary, includes_json, good_for_json, pdf_kind, active)
VALUES
  ('reset-wall-04', 'The Reset Wall - Rest is part of the work.', 'Calm wall art poster — warm cream, sage & clay.', 'print', 'single', 2900, NULL, 0, 1, '/images/reset-wall-04.png', 'NEW', 0,
   'Rest is part of the work. A minimalist serif phrase print on warm cream, in sage and muted clay tones, from The Reset Wall collection. Printed on demand on matte poster paper and shipped rolled in a protective tube.',
   '["Unframed matte poster print, 12×18 in (30×45 cm)","Warm cream background · sage & muted clay palette","Printed on demand in 2–5 business days","Ships rolled in a protective tube — frame not included"]',
   '["Slow living","Rest corners","Daily reminders","Gifts"]', 'free', 0),
  ('reset-wall-05', 'The Reset Wall - Small steps, every day.', 'Calm wall art poster — warm cream, sage & clay.', 'print', 'single', 2900, NULL, 0, 1, '/images/reset-wall-05.png', 'NEW', 0,
   'Small steps, every day. A minimalist serif phrase print on warm cream, in sage and muted clay tones, from The Reset Wall collection. Printed on demand on matte poster paper and shipped rolled in a protective tube.',
   '["Unframed matte poster print, 12×18 in (30×45 cm)","Warm cream background · sage & muted clay palette","Printed on demand in 2–5 business days","Ships rolled in a protective tube — frame not included"]',
   '["Slow living","Studios & desks","Daily reminders","Gifts"]', 'free', 0),
  ('reset-wall-06', 'The Reset Wall - Be where your feet are.', 'Calm wall art poster — warm cream, sage & clay.', 'print', 'single', 2900, NULL, 0, 1, '/images/reset-wall-06.png', 'NEW', 0,
   'Be where your feet are. A minimalist serif phrase print on warm cream, in sage and muted clay tones, from The Reset Wall collection. Printed on demand on matte poster paper and shipped rolled in a protective tube.',
   '["Unframed matte poster print, 12×18 in (30×45 cm)","Warm cream background · sage & muted clay palette","Printed on demand in 2–5 business days","Ships rolled in a protective tube — frame not included"]',
   '["Slow living","Entryways & bedrooms","Daily reminders","Gifts"]', 'free', 0);
