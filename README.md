# Quietfold — Global Printable & Print-on-Demand Commerce Platform

Production-ready global storefront built on **Cloudflare Workers + Static Assets + Cloudflare D1 (SQLite)**, **Paddle Billing (Merchant of Record)**, on-demand **`pdf-lib`** A4 & US Letter PDF generation, a 3-tier **AI Content Studio**, first-party **D1 Analytics + Daily Email Digest**, a password-protected **Admin Command Center**, and full **Mobile PWA** support.

---

## Core Architecture

- **Edge Compute & Storage:** Cloudflare Workers (`Hono`) + Static Assets (`./public`) + Cloudflare D1 SQLite with versioned migrations in `migrations/`.
- **Global Payments (Paddle Billing MoR):**
  - Server: `POST /api/checkout` -> Paddle `POST /transactions` (USD / EUR / GBP) + cryptographic HMAC-SHA256 webhook verification (`Paddle-Signature`) at `POST /api/webhooks/paddle`.
  - Client: Paddle.js v2 Overlay Checkout with automatic **Demo/Sandbox Checkout Mode** when keys are absent.
  - Paddle-ready legal pages: `/terms`, `/privacy`, `/refunds`.
- **Dual Fulfillment & Dropshipping CRO:**
  - Instant Digital PDF (dynamically generated A4 & US Letter PDFs via `pdf-lib` with HMAC-SHA256 signed download links).
  - Global Printed & Bound Edition with interactive Shipping & Delivery Estimator (US, UK, EU, IL, CA, AU, ROW), automatic 15% multi-item bundle discount, free print shipping threshold bar, in-cart upsells, promo codes (`WELCOME10`, `QUIET15`, `FREESHIP`), and persistent `localStorage` cart.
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
npx wrangler secret put ADMIN_SECRET
npx wrangler secret put DOWNLOAD_SECRET
npx wrangler secret put PADDLE_API_KEY
npx wrangler secret put PADDLE_CLIENT_TOKEN
npx wrangler secret put PADDLE_WEBHOOK_SECRET
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put GEMINI_API_KEY

# 4. Deploy Worker + Static Assets + Cron Trigger
npm run deploy
```

Point your Paddle Billing webhook to `https://<your-domain>/api/webhooks/paddle` subscribed to `transaction.completed`, `transaction.paid`, `transaction.payment_failed`, and `adjustment.created`.
