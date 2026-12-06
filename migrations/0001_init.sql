-- Quietfold Global Commerce — Initial Cloudflare D1 Schema (SQLite)

CREATE TABLE IF NOT EXISTS products (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'planners',
  kind TEXT NOT NULL DEFAULT 'single', -- 'single' | 'bundle' | 'free'
  price_usd_cents INTEGER NOT NULL,
  compare_at_usd_cents INTEGER,
  print_addon_usd_cents INTEGER NOT NULL DEFAULT 1400,
  page_count INTEGER NOT NULL DEFAULT 6,
  image_url TEXT NOT NULL,
  badge TEXT,
  bestseller INTEGER NOT NULL DEFAULT 0,
  summary TEXT NOT NULL,
  includes_json TEXT NOT NULL DEFAULT '[]',
  good_for_json TEXT NOT NULL DEFAULT '[]',
  pdf_kind TEXT NOT NULL DEFAULT 'weekly',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  country TEXT NOT NULL DEFAULT 'US',
  currency TEXT NOT NULL DEFAULT 'USD',
  orders_count INTEGER NOT NULL DEFAULT 0,
  total_spent_cents INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  customer_id TEXT,
  customer_email TEXT NOT NULL,
  customer_name TEXT,
  fulfillment_type TEXT NOT NULL DEFAULT 'digital', -- 'digital' | 'print_and_digital'
  shipping_country TEXT NOT NULL DEFAULT 'US',
  shipping_address TEXT,
  shipping_cents INTEGER NOT NULL DEFAULT 0,
  subtotal_cents INTEGER NOT NULL,
  discount_cents INTEGER NOT NULL DEFAULT 0,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  promo_code TEXT,
  items_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'refunded' | 'canceled'
  tracking_number TEXT,
  tracking_carrier TEXT,
  tracking_url TEXT,
  paddle_transaction_id TEXT,
  paddle_mode TEXT NOT NULL DEFAULT 'demo', -- 'paddle' | 'demo'
  download_token TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_orders_paddle_txn ON orders(paddle_transaction_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

CREATE TABLE IF NOT EXISTS generated_content (
  id TEXT PRIMARY KEY,
  product_slug TEXT,
  product_name TEXT NOT NULL,
  content_type TEXT NOT NULL, -- 'description' | 'ad_copy' | 'seo_geo' | 'full_kit'
  tone TEXT NOT NULL DEFAULT 'editorial',
  target_market TEXT NOT NULL DEFAULT 'Global',
  provider TEXT NOT NULL, -- 'gemini' | 'pollinations-free' | 'openrouter-free' | 'huggingface-free' | 'template'
  headline TEXT NOT NULL,
  content_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_generated_content_created ON generated_content(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_generated_content_slug ON generated_content(product_slug);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  country TEXT NOT NULL DEFAULT 'XX',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS activity_feed (
  id TEXT PRIMARY KEY,
  customer_label TEXT NOT NULL,
  product_name TEXT NOT NULL,
  fulfillment_type TEXT NOT NULL DEFAULT 'digital',
  country_code TEXT NOT NULL DEFAULT 'US',
  location_label TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_activity_feed_created ON activity_feed(created_at DESC);

-- Seed core Quietfold catalog
INSERT OR IGNORE INTO products (
  slug, name, tagline, category, kind, price_usd_cents, compare_at_usd_cents,
  print_addon_usd_cents, page_count, image_url, badge, bestseller, summary,
  includes_json, good_for_json, pdf_kind
) VALUES
(
  'weekly-reset-planner',
  'The Weekly Reset Planner',
  'One page a week. Everything out of your head and into a plan.',
  'planners', 'single', 1400, 2200, 1400, 7,
  '/images/weekly.jpg', 'Best seller', 1,
  'A seven-page undated planning system for the week ahead: top priorities, clean Mon–Sun grid, meals, brain dump, and a fifteen-minute Sunday reset.',
  '["Weekly spread with Mon–Sun writing space","Top three priorities + wins box","Brain dump & next-week inbox","Meal plan with grocery column","Weekly review prompts","15-minute Sunday Reset checklist","A4 + US Letter print-ready PDFs"]',
  '["Freelancers","Busy households","Paper-first planners"]',
  'weekly'
),
(
  'daily-focus-planner',
  'The Daily Focus Planner',
  'A single page that replaces three to-do apps.',
  'planners', 'single', 900, 1400, 1200, 5,
  '/images/daily.jpg', 'Focus favorite', 0,
  'Five focused pages for one clear day at a time: three priorities, 6am–9pm hourly timeline, two deep-work blocks, and a two-minute evening shutdown.',
  '["Daily spread with 6am–9pm timeline","Top three + Not Today parking lot","Two deep-work focus blocks","End-of-day shutdown prompts","A4 + US Letter print-ready PDFs"]',
  '["Deep work","Students","Remote teams"]',
  'daily'
),
(
  'habit-tracker-pack',
  'The Habit Tracker Pack',
  'Mark the day. Watch the streak build itself.',
  'habits', 'single', 1200, 1800, 1200, 4,
  '/images/habit.jpg', NULL, 0,
  'A monthly 12-habit grid, a 66-day neural streak tracker, and a short weekly reflection — clean, tactile habit building without notification fatigue.',
  '["Monthly grid for 12 habits x 31 days","66-day streak tracker","Weekly habit reflection page","A4 + US Letter print-ready PDFs"]',
  '["Morning routines","Training plans","Reading goals"]',
  'habit'
),
(
  'home-systems-binder',
  'The Home Systems Binder',
  'Stop re-deciding how your house runs.',
  'home', 'single', 1600, 2400, 1600, 8,
  '/images/home.jpg', NULL, 0,
  'Eight calm operational sheets for a tidy home: cleaning zones, seasonal maintenance log, household inventory, trades contacts, and monthly reset.',
  '["Weekly cleaning routine by zone","Monthly deep-clean checklist","Home maintenance & warranty log","Household inventory sheet","Trades & emergency directory","Seasonal reset checklist","A4 + US Letter print-ready PDFs"]',
  '["New homeowners","Renters","Shared households"]',
  'home'
),
(
  'simple-budget-planner',
  'The Simple Budget Planner',
  'One month, one page, no spreadsheet.',
  'finance', 'single', 1500, 2200, 1400, 8,
  '/images/budget.jpg', NULL, 0,
  'A clear printable budget you will actually keep up with: income & fixed costs, bills calendar, savings goal bars, debt payoff log, and monthly net check-in.',
  '["Monthly budget sheet (income + expenses)","Bills & subscriptions calendar","Savings goals with progress bars","Debt payoff log","Monthly check-in & net total","A4 + US Letter print-ready PDFs"]',
  '["First budgets","Debt payoff","Goal savers"]',
  'budget'
),
(
  'complete-collection',
  'The Complete Quietfold Collection',
  'Every planner in the studio, in one 30-page master edition.',
  'bundles', 'bundle', 3900, 6600, 2200, 30,
  '/images/collection.jpg', 'Save 41%', 1,
  'All five signature planners in one cohesive system plus the bonus Reset Checklist. Instant A4 & US Letter PDFs — or add spiral-bound global print delivery.',
  '["The Weekly Reset Planner (7 pages)","The Daily Focus Planner (5 pages)","The Habit Tracker Pack (4 pages)","The Home Systems Binder (8 pages)","The Simple Budget Planner (8 pages)","Bonus: The Reset Checklist (2 pages)","A4 + US Letter PDFs, undated forever"]',
  '["Starting fresh","Gifting","Complete desk reset"]',
  'bundle'
),
(
  'reset-checklist',
  'The Reset Checklist',
  'A free two-page reset for your week and your home.',
  'free', 'free', 0, 0, 0, 2,
  '/images/checklist.jpg', 'Free sample', 0,
  'Try our typography and paper layout free: a fifteen-minute Sunday reset and a one-page calm house reset in both A4 and US Letter.',
  '["15-minute Sunday reset checklist","One-page house reset sheet","A4 + US Letter PDFs"]',
  '["Trying Quietfold","Calmer Sundays"]',
  'free'
);

-- Seed realistic global initial order activity for storefront social proof
INSERT OR IGNORE INTO activity_feed (id, customer_label, product_name, fulfillment_type, country_code, location_label, created_at) VALUES
  ('act_01', 'Hannah M.', 'The Complete Quietfold Collection', 'print_and_digital', 'GB', 'London, UK', datetime('now', '-42 minutes')),
  ('act_02', 'David K.', 'The Weekly Reset Planner', 'digital', 'US', 'Austin, Texas', datetime('now', '-2 hours')),
  ('act_03', 'Clara V.', 'The Home Systems Binder', 'print_and_digital', 'DE', 'Munich, Germany', datetime('now', '-5 hours')),
  ('act_04', 'Noa R.', 'The Complete Quietfold Collection', 'digital', 'IL', 'Tel Aviv, Israel', datetime('now', '-8 hours')),
  ('act_05', 'Liam T.', 'The Simple Budget Planner', 'digital', 'CA', 'Toronto, Canada', datetime('now', '-14 hours')),
  ('act_06', 'Sophie B.', 'The Daily Focus Planner', 'print_and_digital', 'AU', 'Melbourne, Australia', datetime('now', '-1 day')),
  ('act_07', 'Lukas S.', 'The Habit Tracker Pack', 'digital', 'NL', 'Amsterdam, Netherlands', datetime('now', '-1 day', '-5 hours')),
  ('act_08', 'Rachel W.', 'The Complete Quietfold Collection', 'print_and_digital', 'US', 'Seattle, Washington', datetime('now', '-2 days'));
