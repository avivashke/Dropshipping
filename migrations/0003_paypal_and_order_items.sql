-- Add PayPal Checkout Orders v2 columns and normalized order_items table

ALTER TABLE orders ADD COLUMN payment_provider TEXT NOT NULL DEFAULT 'paypal';
ALTER TABLE orders ADD COLUMN paypal_order_id TEXT;
ALTER TABLE orders ADD COLUMN paypal_capture_id TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_paypal_order ON orders(paypal_order_id);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  product_slug TEXT NOT NULL,
  product_name TEXT NOT NULL,
  qty INTEGER NOT NULL DEFAULT 1,
  unit_cents INTEGER NOT NULL,
  line_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  fulfillment_type TEXT NOT NULL DEFAULT 'digital',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
