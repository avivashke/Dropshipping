-- Pinterest API v5 Auto-Marketing Queue & OAuth Token Storage

CREATE TABLE IF NOT EXISTS pinterest_tokens (
  id TEXT PRIMARY KEY, -- singleton 'primary'
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_type TEXT NOT NULL DEFAULT 'bearer',
  scope TEXT,
  username TEXT,
  expires_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pinterest_queue (
  id TEXT PRIMARY KEY,
  pin_key TEXT NOT NULL UNIQUE,
  product_slug TEXT NOT NULL,
  board_name TEXT NOT NULL,
  board_id TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  image_path TEXT NOT NULL,
  link_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued', -- 'queued' | 'posted' | 'failed'
  pinterest_pin_id TEXT,
  error_message TEXT,
  posted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_pinterest_queue_status ON pinterest_queue(status, created_at ASC);
