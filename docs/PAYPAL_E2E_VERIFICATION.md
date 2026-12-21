# Quietfold — PayPal & Customer Journey Verification (2026-12-21)

## Method
Read-only + demo/sandbox checks only. No real charges, no test purchase with real money, no publishing, no outreach, no spending.

## What was verified (local, demo mode, no PayPal creds)
Environment: wrangler dev on 127.0.0.1:8787 with .dev.vars (PAYPAL_ENV=sandbox, no PAYPAL_CLIENT_ID/SECRET). Migrations 0001-0007 applied to local D1.

1. App boot: wrangler dev started, "Ready on http://127.0.0.1:8787". (Evidence: wrangler log.)
2. /api/health: {"ok":true, "paypalConfigured":false, "paypalEnv":"sandbox", "aiPrimary":"free-web-pool"}. (Evidence: curl.)
3. /api/catalog: 7 live products returned; "gentle-weekly-reset" absent (draft isolated); paypalConfigured false. (Evidence: curl + node parse.)
4. Draft isolation in DB: gentle-weekly-reset row active=0, page_count=15. (Evidence: wrangler d1 execute.)
5. Newsletter capture: POST /api/newsletter with test email -> 200, returns free PDF links (A4 + Letter). (Evidence: curl.)
6. Demo checkout (no PayPal creds): POST /api/checkout with weekly-reset-planner x1 -> mode=demo, status=paid, amountCents=1400, orderId QF-..., downloadLinks (A4+Letter) returned, checkoutUrl to success. (Evidence: curl.)
7. Order recorded: GET /api/orders/:id -> status=paid, payment_provider=paypal, downloadLinks=true. (Evidence: curl.)
8. Digital delivery: GET /api/download?t=...&size=a4 -> HTTP 200, Content-Type application/pdf, filename quietfold-weekly-reset-planner-a4.pdf. (Evidence: curl -I.)
9. PayPal return route without creds: GET /api/paypal/return?order=...&token=FAKE -> 302 redirect to /?checkout=error#orders (no crash, no capture attempted). (Evidence: curl -I.)
10. Typecheck: tsc --noEmit exit 0. Dry-run: 62 assets, 1142.56 KiB, no deploy.

## What was NOT verified (needs Aviv's specific approval / live creds)
- Live PayPal OAuth token fetch (requires PAYPAL_CLIENT_ID/SECRET secrets on Cloudflare; not present in repo, correct).
- Live PayPal order creation + approve URL + capture + COMPLETED status (would create a real order on PayPal; not done to avoid charges).
- Success/failure/cancel handling with a real PayPal sandbox account (requires sandbox buyer credentials; not run).
- Confirmation email delivery (RESEND_API_KEY not configured locally; sendEmail returns sent:false; email path exercised only in code review, not end-to-end).
- Admin alert email (same).
- Print fulfillment dispatch (no real print hub integration; status set to 'processing' in code path for print_and_digital).
- Refund flow (not implemented as an automated endpoint; manual via admin).
- Production domain (APP_URL currently workers.dev; custom domain commented out in wrangler.toml).

## Code-path review (static)
- /api/checkout: server-side pricing via priceCart (draft products filtered); order + order_items inserted; PayPal order created when creds present; demo fallback when not.
- /api/paypal/return: validates order+paypal_order_id match; calls capturePayPalOrder; on COMPLETED calls markOrderPaidAndNotify (status update, customer upsert, activity_feed, emails).
- markOrderPaidAndNotify is idempotent (alreadyPaid guard).
- capturePayPalOrder handles ORDER_ALREADY_CAPTURED idempotently.
- Download token signed with DOWNLOAD_SECRET; verified in /api/download.
- Order lookup by id or email returns downloadLinks only when paid.

## PayPal config status
- PAYPAL_ENV=live in wrangler.toml (production).
- Secrets PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET are NOT in repo (correct; set via wrangler secret put).
- Whether they are actually set on the deployed Worker cannot be verified from this repo; check via deployed /api/health (paypalConfigured) or wrangler secret list (requires auth, not run).

## Approvals needed from Aviv
1. Confirm PAYPAL_CLIENT_ID/SECRET are set on the deployed Worker (run `npx wrangler secret list` or check deployed /api/health paypalConfigured=true). If not set, set them.
2. Approve a sandbox end-to-end test with sandbox buyer credentials (no real money) to validate approve + capture + emails.
3. Approve setting RESEND_API_KEY (or confirm it is set) so transactional emails work.
4. Approve any production deploy (npm run deploy) of the SEO/GEO + marketing changes.