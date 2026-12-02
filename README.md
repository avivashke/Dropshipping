# Quietfold — Digital Printable Planner Storefront

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Cloudflare%20Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)](https://quietfold.avivashke95.workers.dev)
[![Next.js](https://img.shields.io/badge/Next.js-15%20App%20Router-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-OpenNext%20Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)](https://opennext.js.org/cloudflare)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](./LICENSE)

A production-ready digital commerce platform for undated printable planners delivered as on-demand, cryptographically signed PDF downloads. Built with **Next.js 15**, **TypeScript**, **Tailwind CSS v4**, and **`pdf-lib`**, deployed edge-natively on **Cloudflare Workers** via `@opennextjs/cloudflare`.

**Live Storefront:** [quietfold.avivashke95.workers.dev](https://quietfold.avivashke95.workers.dev)

---

## Key Features

- **Dynamic On-Demand PDF Engine (`src/lib/pdf/`):** Generates print-ready planners in both **A4** and **US Letter** formats directly at the edge using `pdf-lib` — zero pre-rendered file storage required.
- **End-to-End Commerce Flow:** Full catalog, product pages, cart, checkout abstraction (Stripe & Lemon Squeezy), signed HMAC download tokens (`src/lib/token.ts`), webhook verification, and legal/FAQ pages.
- **Zero-Key Demo Checkout Mode:** Out of the box (without payment keys), the storefront runs a full demo checkout that generates and delivers real printable PDFs end-to-end.
- **Automated Support Inbox (`src/lib/agentmail.ts`):** Integrates AgentMail webhooks with signature verification for automated customer reply handling.
- **Automated Edge CI/CD:** Pushes to `main` deploy automatically to Cloudflare Workers via `.github/workflows/deploy.yml`.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19, TypeScript 5.8 |
| Styling | Tailwind CSS v4 |
| PDF Generation | `pdf-lib` (dynamic A4 & US Letter layouts) |
| Edge Runtime | Cloudflare Workers via `@opennextjs/cloudflare` |
| Commerce & Comms | Stripe / Lemon Squeezy webhooks, Resend, AgentMail |

---

## Project Structure

| Path | Purpose |
| --- | --- |
| `src/lib/catalog.ts` | Product catalog, pricing, and cart totals |
| `src/lib/pdf/` | Programmatic printable PDF generator (A4 + US Letter) |
| `src/lib/checkout.ts` | Stripe & Lemon Squeezy checkout provider integration |
| `src/lib/token.ts` | Cryptographically signed download tokens & webhook verification |
| `src/app/api/checkout` | Checkout session creation endpoint |
| `src/app/api/stripe/webhook` | Payment confirmation & fulfillment email trigger |
| `src/app/api/download` | Token-verified on-demand PDF streaming endpoint |
| `src/lib/agentmail.ts` | Automated support inbox & reply logic |
| `src/app/api/agentmail/*` | Signature-verified reply webhook & owner inbox setup |
| `src/app/launch` | Owner-only deployment & launch checklist (`?key=ADMIN_TOKEN`) |

---

## Local Development

```bash
bun install
cp .env.example .env.local       # Optional — demo checkout mode works without keys
bun run dev                      # http://127.0.0.1:3000
```

### Run on Local Cloudflare `workerd` Runtime

```bash
bun run cf:build
cp .dev.vars.example .dev.vars
bunx wrangler dev --port 8787
```

---

## Deployment (Cloudflare Workers)

Configure production secrets once and deploy via OpenNext:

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

Set `NEXT_PUBLIC_SITE_URL` to your production origin before building and point your Stripe webhook to `https://<your-domain>/api/stripe/webhook`.

---

## License

This project is licensed under the [MIT License](./LICENSE).
