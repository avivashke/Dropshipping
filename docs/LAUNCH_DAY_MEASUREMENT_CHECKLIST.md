# Launch-Day Measurement Checklist — The Gentle Weekly Reset Kit (DRAFT, AWAITING AVIV)

Status: DRAFT / AWAITING AVIV. No publish, post, send, deploy, push, merge, or spend has been performed.
Product: The Gentle Weekly Reset Kit. Slug: `gentle-weekly-reset`.
Verified prices (do not change without Aviv approval): digital $12.00, compare-at $18.00, print addon $14.00, 15 pages.
Purpose: What to watch in the first 24 hours and 7 days after Aviv approves launch. Read-only measurement only. No auto-actions.

## Hard limits

- No publish, post, send, deploy, push, merge, spend, or account creation.
- No real checkout test that creates or captures an order. Measurement is read-only.
- All actions stay behind the Aviv gate. Gate: Aviv confirms $12 launch + capture/email go-ahead.
- Secrets by env var name only; never values.

## 0. Pre-launch baseline (read before flip)

- [ ] `/api/health` returns 200; `paypalConfigured` true; `paypalEnv` live.
- [ ] `/api/catalog` returns gentle at priceUsdCents 1200 / compareAtUsdCents 1800 / printAddonUsdCents 1400 / pageCount 15.
- [ ] `/product/gentle-weekly-reset` returns 200.
- [ ] Local D1: `SELECT COUNT(*) FROM marketing_drafts WHERE status='published'` = 0; `SELECT COUNT(*) FROM orders` = 0.
- [ ] Typecheck exit 0; regression 31/31 PASS.

## 1. Data sources (where to read)

- Orders + revenue: D1 `orders` table (local: `npx wrangler d1 execute quietfold-db --local --command "SELECT COUNT(*) AS orders, COALESCE(SUM(total_cents),0) AS revenue_cents FROM orders;"`; remote: add `--remote`).
- Order items: D1 `order_items` table (product_slug, quantity, price_cents).
- Marketing drafts: D1 `marketing_drafts` (status counts) or admin API `GET /api/admin/marketing-drafts` with `x-admin-secret`.
- Funnel events: D1 `analytics_events` (event_type in pageview, product_view, add_to_cart, checkout_open, checkout_submit, pdf_download, whatsapp_click, contact_submit).
- Workers health/errors: Cloudflare dashboard → Workers & Pages → quietfold → Metrics (requests, errors, CPU time). Read-only.
- PayPal captures: PayPal dashboard → Activity / Transactions (read-only). No capture performed by us.
- Pinterest: Pinterest Analytics → pin impressions, saves, outbound clicks (read-only).
- Email delivery: Resend dashboard / owner inbox (read-only; no sends triggered by us beyond app flow).

## 2. First 24 hours — watch list

Metrics (read every 2–4 hours):

1. Orders count and revenue (D1 `orders`).
2. Checkout funnel drop-off: product_view → add_to_cart → checkout_open → checkout_submit (D1 `analytics_events` grouped by event_type).
3. Error rate: Workers 5xx count / total requests (Cloudflare metrics).
4. Failed checkout attempts: count of checkout_submit without a matching order (compare analytics_events vs orders).
5. PDF downloads: count of `pdf_download` events (should match paid orders).
6. Traffic source: `referrer` column in analytics_events (Pinterest vs direct vs other).
7. Pinterest pin impressions / saves / outbound clicks (Pinterest Analytics).
8. Contact messages / live chat volume (D1 `contact_messages`).

Thresholds (24h):
- Keep running if: error rate < 2% and no payment discrepancy.
- Investigate if: checkout_submit > 0 but orders = 0 (possible PayPal return failure).
- Investigate if: pdf_download count != paid order count (delivery mismatch).
- Pause marketing (do not spend) if: error rate > 5% or any 5xx on checkout path.

## 3. First 7 days — watch list

Metrics (read daily):

1. Daily orders and revenue trend (D1 `orders` by day).
2. Conversion rate = orders / product_view (or sessions) per day.
3. Refund requests = contact_messages mentioning refund/cancel (read-only count).
4. Refund rate = refunds / orders (target < 5%; investigate > 10%).
5. Marketing drafts status: published count must stay 0 until gate (D1 `marketing_drafts`).
6. Pinterest pin performance per variant: impressions, saves, outbound clicks (Pinterest Analytics).
7. Top traffic source by orders (join analytics_events referrer to orders by time).
8. Email delivery: order confirmation emails sent vs orders (Resend dashboard).

Thresholds (7d):
- Keep current price/copy if: >= 1 order within 7 days, OR >= 1 checkout_submit with no errors.
- Consider price test (only after Aviv approval) if: > 100 product views and 0 checkout_submit.
- Kill/pause the traffic test if: 0 outbound clicks from Pinterest after 7 days on a variant.
- Keep the winning pin variant; retire the bottom two (per HOOK_VARIANTS testing rules).
- Investigate if: refund rate > 10% or any chargeback.

## 4. Exact queries (copy-paste, read-only)

Orders + revenue:
`SELECT COUNT(*) AS orders, COALESCE(SUM(total_cents),0) AS revenue_cents FROM orders;`

Funnel by event:
`SELECT event_type, COUNT(*) AS n FROM analytics_events WHERE event_type IN ('product_view','add_to_cart','checkout_open','checkout_submit','pdf_download') GROUP BY event_type;`

Marketing draft status:
`SELECT status, COUNT(*) AS n FROM marketing_drafts GROUP BY status;`

Refund-ish contacts:
`SELECT COUNT(*) AS n FROM contact_messages WHERE lower(message) LIKE '%refund%' OR lower(message) LIKE '%cancel%';`

Gentle order items:
`SELECT COUNT(*) AS n, COALESCE(SUM(price_cents*quantity),0) AS cents FROM order_items WHERE product_slug='gentle-weekly-reset';`

## 5. Kill / keep decision (Aviv only)

- Keep: price $12, copy, and pin variant if orders or checkout_submit appear within 7 days with no errors.
- Test next variant (Aviv approves): if > 100 product views and 0 checkout_submit after 7 days.
- Pause all publishing: if error rate > 5%, payment discrepancy, or refund rate > 10%.
- Never auto-publish, auto-send, or auto-capture. All flips require Aviv's specific approval.

## 6. Sign-off

- [ ] Aviv approves measurement plan.
- [ ] Aviv confirms $12 launch + capture/email go-ahead.
- Only after both: execute launch flip per AVIV_LAUNCH_GATE_CHECKLIST.md; then run this checklist.

Status: DRAFT / AWAITING AVIV. No publish, post, send, deploy, push, merge, or spend performed.
