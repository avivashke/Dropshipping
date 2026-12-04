# Security Policy

## Reporting a Vulnerability
If you discover a security or privacy issue in **Quietfold**, please report it responsibly to **Aviv Ashkenazi** at **avivashke95@gmail.com** instead of opening a public issue.

- **Contact:** `avivashke95@gmail.com`
- **Preferred Languages:** Hebrew (`he`), English (`en`)
- **Initial Acknowledgement:** Within 72 hours.

## Security Controls
- Paid checkout fulfillment enforces server-side `checkoutMode() === "demo"` checks; live deployments never honor `?demo=1`.
- `DOWNLOAD_SECRET` requires explicit secret configuration in production (no hardcoded HMAC fallback).
- Owner routes (`/launch`, `/api/agentmail/inbox`) require `Authorization: Bearer <ADMIN_TOKEN>` header authentication checked with constant-time comparison.
- Third-party analytics (GA4, Meta Pixel, PostHog, IonBlink) load only after explicit user consent.
- Security headers (CSP, HSTS, XFO, nosniff, Referrer-Policy) enforced across `src/middleware.ts`, `next.config.ts`, and `public/_headers`.
