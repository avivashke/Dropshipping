-- Quietfold — Gentle Weekly Reset Kit (DRAFT, active = 0)
-- Draft product: wired for PDF generation but hidden from /api/catalog.
-- To launch: after reviewing QA, run: UPDATE products SET active=1 WHERE slug='gentle-weekly-reset';

INSERT OR IGNORE INTO products (
  slug, name, tagline, category, kind, price_usd_cents, compare_at_usd_cents,
  print_addon_usd_cents, page_count, image_url, badge, bestseller, summary,
  includes_json, good_for_json, pdf_kind, active
) VALUES (
  'gentle-weekly-reset',
  'The Gentle Weekly Reset Kit',
  'One room a day. Twenty minutes. A calm house, without the overwhelm.',
  'home', 'single', 1200, 1800, 1400, 15,
  '/images/gentle-weekly-reset.jpg', 'NEW', 0,
  'A 15-page undated viral-ready reset system: fridge-friendly weekly zone plan, morning and evening reset checklists, five room-by-room 20-minute room resets, a 10-minute guests-are-coming reset, brain dump, and 12-week reset tracker.',
  '["Fridge-friendly weekly zone plan (Mon-Sun)","Morning + evening reset checklists","Five 20-minute room resets: kitchen, bathroom, living, bedroom, entrance","10-minute guests-are-coming emergency reset","Brain dump + tomorrow list","12-week reset tracker + monthly deep-zone page","A4 + US Letter print-ready PDFs (plus Goodnotes)"]',
  '["Overwhelmed renters","Busy parents","Fridge-plan lovers","ADHD-friendly routines"]',
  'reset',
  0
);
