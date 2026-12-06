# Quietfold — Global Printable & Print-on-Demand Commerce Platform

[![Live Site](https://img.shields.io/badge/Live%20Store-quietfold.workers.dev-F38020?style=flat-square&logo=cloudflare&logoColor=white)](https://quietfold.avivashke95.workers.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Hono](https://img.shields.io/badge/Hono-4.7-E36002?style=flat-square&logo=hono&logoColor=white)](https://hono.dev/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-F38020?style=flat-square&logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/workers/)
[![PayPal Checkout](https://img.shields.io/badge/Billing-PayPal%20Orders%20v2-00457C?style=flat-square&logo=paypal&logoColor=white)](https://developer.paypal.com/docs/api/orders/v2/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](./LICENSE)

**Live Storefront:** [quietfold.avivashke95.workers.dev](https://quietfold.avivashke95.workers.dev)

Production-ready global storefront built on **Cloudflare Workers + Static Assets + Cloudflare D1 (SQLite)**, **PayPal Checkout Orders v2 REST API** (Visa, Mastercard, American Express & PayPal via guest card checkout), on-demand **`pdf-lib`** A4 & US Letter PDF generation, a 3-tier **AI Content Studio**, first-party **D1 Analytics + Daily Email Digest**, a password-protected **Admin Command Center**, and full **Mobile PWA** support.

---

## Core Architecture

- **Edge Compute & Storage:** Cloudflare Workers (`Hono`) + Static Assets (`./public`) + Cloudflare D1 SQLite with versioned migrations in `migrations/` (`orders`, `order_items`, `customers`, `products`, `generated_content`, `analytics_events`, `contact_messages`, `activity_feed`).
- **Global Payments (PayPal Checkout Orders v2 REST API — Zero Heavy SDK):**
  - Pure Cloudflare Workers `fetch` integration in `src/services/paypal.ts` supporting `PAYPAL_ENV` (`live` -> `https://api-m.paypal.com`, `sandbox` -> `https://api-m.sandbox.paypal.com`).
  - OAuth 2.0 client credentials (`/v1/oauth2/token`), server-authoritative order creation (`POST /v2/checkout/orders`, `intent: "CAPTURE"`, `landing_page: "GUEST_CHECKOUT"` for Visa/Mastercard without a PayPal account), and secure server-side capture on `GET /api/paypal/return?order=<orderId>` saving `paypal_order_id` and `paypal_capture_id` in D1.
  - Multi-currency support (**USD / EUR / GBP**) and automatic **Demo Mode** when `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET` are not yet set.
  - Clean legal pages linked from the Footer: `/terms`, `/privacy`, `/refunds`.
- **Dual Fulfillment & Dropshipping CRO:**
  - Instant Digital PDF (dynamically generated A4 & US Letter PDFs via `pdf-lib` with HMAC-SHA256 signed download links).
  - Global Printed & Bound Edition with interactive Shipping & Delivery Estimator (US, UK, EU, IL, CA, AU, ROW), automatic 15% multi-item bundle discount, free print shipping progress bar, in-cart upsells, promo codes (`WELCOME10`, `QUIET15`, `FREESHIP`), and persistent `localStorage` cart.
  - Self-service **My Orders** portal (`/api/orders/:id` & `/api/orders?email=...`) with tracking details & PDF re-downloads.
- **Modular 3-Tier AI Merchandising & Ad Engine (`src/services/ai.ts`):**
  1. **Google Gemini 2.5 Flash** (`GEMINI_API_KEY`)
  2. **Free Open Web Model Pool** (Pollinations AI, OpenRouter free tier, HuggingFace Inference Router)
  3. **Smart Editorial Template Engine** (guaranteed non-failing fallback)
- **Analytics, Daily Digest & Transactional Mail:**
  - Tracks pageviews (with Cloudflare country code), clicks, product views, cart adds, checkout starts, WhatsApp clicks, AI generations, and contact messages in D1.
  - Cloudflare Cron Trigger (`0 7 * * *`) sends a daily 24h digest to `avivashke95@gmail.com` via Resend API, plus instant paid-order, customer confirmation, tracking update, and contact alerts.
- **Admin Dashboard (`/admin`):** Protected by `ADMIN_SECRET` with 24h KPIs, order status & tracking management, contact inbox, AI content log, and one-click **Send Daily Digest Now**.
- **Mobile PWA & Support:** Custom logo & 192/512px icons, `manifest.webmanifest`, `sw.js`, Android native install prompt + iOS Add to Home Screen guide, mobile drawer menu, and floating WhatsApp chat (`+972-58-673-5953`).

---

## Local Development & Verification

```bash
npm install
npm run typecheck
npm run db:migrate:local
npm run dry-run
npm run dev
```

## Production Deployment on Cloudflare

```bash
# 1. Create D1 database & put its database_id into wrangler.toml
npx wrangler d1 create quietfold-db

# 2. Apply remote migrations
npm run db:migrate:remote

# 3. Set production secrets
npx wrangler secret put PAYPAL_CLIENT_ID
npx wrangler secret put PAYPAL_CLIENT_SECRET
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put ADMIN_SECRET
npx wrangler secret put DOWNLOAD_SECRET
npx wrangler secret put GEMINI_API_KEY

# 4. Deploy Worker + Static Assets + Cron Trigger
npm run deploy
```
