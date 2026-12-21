-- Draft marketing infrastructure (NOT applied; ready for local/remote apply on approval)
-- All tables are additive and safe to apply. No data changes to existing tables.

CREATE TABLE IF NOT EXISTS marketing_drafts (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL,            -- 'pinterest' | 'instagram' | 'seo' | 'email'
  product_slug TEXT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  image_path TEXT,
  link_url TEXT,
  status TEXT NOT NULL DEFAULT 'draft',  -- 'draft' | 'approved' | 'published' | 'rejected'
  approved_by TEXT,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS utm_links (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  destination_url TEXT NOT NULL,
  source TEXT NOT NULL,             -- 'pinterest' | 'instagram' | 'email' | 'seo'
  medium TEXT,
  campaign TEXT,
  clicks INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS geo_visibility_checks (
  id TEXT PRIMARY KEY,
  query TEXT NOT NULL,
  engine TEXT NOT NULL,             -- 'chatgpt' | 'gemini' | 'perplexity' | 'google'
  cited INTEGER NOT NULL DEFAULT 0, -- 1 if Quietfold cited
  snippet TEXT,
  checked_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_marketing_drafts_status ON marketing_drafts(status);
CREATE INDEX IF NOT EXISTS idx_marketing_drafts_channel ON marketing_drafts(channel);
CREATE INDEX IF NOT EXISTS idx_utm_links_slug ON utm_links(slug);
CREATE INDEX IF NOT EXISTS idx_geo_visibility_engine ON geo_visibility_checks(engine);