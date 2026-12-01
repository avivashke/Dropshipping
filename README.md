# Quietfold

A complete digital-product store: undated printable planners sold as instant PDF downloads.
Storefront, cart, checkout, order delivery and legal pages are built; only payment/email keys are missing.

**Niche:** printable planners (zero inventory, global delivery, minimal regulatory surface).
**Stack:** Next.js 15 (App Router, TypeScript, Tailwind v4) · PDF generated on demand with `pdf-lib` · Cloudflare Workers via `@opennextjs/cloudflare`.

## Quick start

```bash
bun install
cp .env.example .env.local   # optional — without keys the store runs in demo checkout mode
bun run dev                  # http://127.0.0.1:3000
```

Demo mode completes a purchase without charging a card and hands over real, generated PDFs — the
whole delivery path can be tested before any account exists.

## Run it exactly as Cloudflare will

```bash
bun run cf:build
cp .dev.vars.example .dev.vars   # local Worker env
bunx wrangler dev --port 8787    # workerd, same runtime as production
```

## Deploy to Cloudflare

```bash
bunx wrangler login
bunx wrangler secret put STRIPE_SECRET_KEY
bunx wrangler secret put STRIPE_WEBHOOK_SECRET
bunx wrangler secret put DOWNLOAD_SECRET
bunx wrangler secret put RESEND_API_KEY
bunx wrangler secret put AGENTMAIL_API_KEY
bunx wrangler secret put AGENTMAIL_WEBHOOK_SECRET
bunx wrangler secret put ADMIN_TOKEN
bun run cf:deploy
```

Set `NEXT_PUBLIC_SITE_URL` to the final origin before building (public values are inlined at build
time), add the custom domain in `wrangler.jsonc`, and point the Stripe webhook at
`https://<your-domain>/api/stripe/webhook`.

Pushes to `main` deploy automatically through `.github/workflows/deploy.yml` once
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are set as repository secrets.

Full walkthrough (accounts, tax, launch plan) in **[docs/LAUNCH.md](docs/LAUNCH.md)** — in Hebrew.

## Where things live

| Path | What |
| --- | --- |
| `src/lib/catalog.ts` | products, prices, cart totals |
| `src/lib/pdf/` | the printable PDF engine (A4 + US Letter) |
| `src/lib/checkout.ts` | Stripe and Lemon Squeezy checkout |
| `src/lib/token.ts` | signed download links, webhook signature checks |
| `src/app/api/checkout` | create a checkout session |
| `src/app/api/stripe/webhook` | confirm payment, email the files |
| `src/app/api/download` | build and serve the PDF for a signed link |
| `src/lib/agentmail.ts` | support inbox, automatic answers to replies |
| `src/app/api/agentmail/webhook` | signature-verified reply webhook |
| `src/app/api/agentmail/inbox` | owner-only setup: create the support inbox |
| `src/app/launch` | owner-only connection checklist (`?key=ADMIN_TOKEN`) |
| `src/lib/site.ts` | brand copy, FAQ, business details |
