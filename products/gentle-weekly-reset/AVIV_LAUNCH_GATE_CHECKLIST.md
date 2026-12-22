# Aviv Launch-Gate Checklist — The Gentle Weekly Reset Kit

Local doc only. No publish, deploy, merge, push, spend, or account creation has been performed. Product is live in code at $12.00 PayPal (live) awaiting Aviv's confirmation.

## Current state (verified locally 2026-12-22)

- Branch: `qa/prelaunch-consistency-audit` (local only, not pushed).
- Slugs/prices checked (exact values):
  - `gentle-weekly-reset`: priceUsdCents=1200 ($12.00), compareAtUsdCents=1800 ($18.00), printAddonUsdCents=1400 ($14.00), pageCount=15.
  - Savings % (digital): 1 - 1200/1800 = 33% (matches quick-view "Save 33%").
  - Checkout dry-run total (digital, USD, 1 unit, no promo): amountCents=1200 ($12.00). PDF download returned HTTP 200.
  - Trust copy: "30-day money-back · Instant A4 + Letter PDF · Secure PayPal checkout" on product card + quick view. FAQ visible with footer link.
  - Marketing drafts: published count = 0 (local D1). No capture, no email send, no real charge.
- Typecheck: exit 0. Regression: 31/31 PASS. Dry-run: 62 assets / 1157.26 KiB.

## Gate 1 — Confirm $12 launch price intended

- [ ] Aviv confirms digital $12.00 / compare-at $18.00 / print addon $14.00 / 15 pages is the intended launch price.
- [ ] If a price test is wanted, pick from `PRICING_TEST_MATRIX.md` (Tests A-E) — only after launch, not before.
- If "No / Change": update `src/services/catalog.ts` (`priceUsdCents`, `compareAtUsdCents`, `printAddonUsdCents`) and migration `0005` row, then re-run regression.

## Gate 2 — Capture + email delivery go-ahead

- [ ] Aviv authorizes a real sandbox buyer-approval + capture test (no prior capture performed).
- [ ] Aviv authorizes order-confirmation email delivery test (Resend).
- Until go-ahead: keep PAYPAL_ENV as configured; do not capture; demo mode only locally.

## Gate 3 — Publish steps (only after Gates 1 and 2)

1. Confirm working tree clean on the approved branch.
2. Run `npm run typecheck` (expect exit 0) and `npm run test:regression:draft-only` (expect 31/31 PASS).
3. Run `npm run dry-run` (expect 62 assets) — no deploy yet.
4. Apply any pending migrations to remote D1 (`npm run db:migrate:remote`) if not already applied.
5. Set gentle active=1 on remote (already done at 6f68aa4); verify `SELECT active FROM products WHERE slug='gentle-weekly-reset'` returns 1.
6. Push approved branch to origin and merge to `main` (Aviv approval required).
7. Deploy: `npm run deploy` (creates new deploy version; record version id).
8. Verify live: `/api/health` (paypalConfigured true, live), `/api/catalog` (gentle present, $12.00), `/product/gentle-weekly-reset` returns 200, pin image 200.
9. Run one sandbox checkout (buyer approval) and capture; verify email delivery; do NOT leave test order in production (delete after).
10. Record: commit hash, migration, deploy version, live URLs in `AVIV_APPROVAL_PACK.md`.

## Hard limits (never violate)

- No publish / deploy / merge / push to protected branches without Aviv approval.
- No real checkout / capture / email / sends.
- No spending, credit purchases, or account creation.
- Secrets by env var name only; no values stored or invented.
- Keep `draft: true` removal and `active = 1` only at the approved launch flip.

## Proof (this audit)

- published count = 0 (local D1, marketing_drafts).
- No capture performed; no email sent; no real charge.
- All checkout activity was demo mode on localhost only; test order deleted.
- Regression: 31/31 PASS. Typecheck: exit 0. Dry-run: 62 assets / 1157.26 KiB.
