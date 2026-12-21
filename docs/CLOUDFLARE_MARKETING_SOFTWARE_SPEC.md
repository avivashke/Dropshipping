# Quietfold — Cloudflare Marketing Software Spec (2026-12-21)

## Goal
Responsible marketing/SEO/GEO tooling on the existing Cloudflare stack (Workers + Pages + D1 + KV + Queues + Cron), with human approval before any publish/send. No new spending or accounts.

## Components
1. GEO visibility tracker
   - Cron (daily) queries a fixed list of buyer queries against AI engines (where APIs available) and records whether Quietfold is cited (geo_visibility_checks).
   - Dashboard in /admin (read-only table).
2. Scheduled draft generator
   - Cron (weekly) generates Pinterest/Instagram/SEO draft copy via the existing AI pipeline (src/services/ai.ts) and stores rows in marketing_drafts (status='draft').
   - Never auto-publishes; status flips only via admin approval.
3. Pinterest/Instagram draft queue
   - Reuses pinterest_queue (exists) + marketing_drafts (new) for IG drafts.
   - Approval queue UI in /admin: approve/reject/edit before scheduling.
4. UTM/link tracking
   - utm_links table + a redirect endpoint /go/:slug that increments clicks and redirects to destination. Used in pins and social posts.
5. Lead capture
   - /api/newsletter already captures email + country; add consent flag + source UTM; store in newsletter_subscribers (existing). No third-party email provider beyond Resend.
6. Approval queue
   - All marketing_drafts and pinterest_queue rows require status='approved' before publish. Cron only publishes 'approved' (or 'queued' for legacy pins).

## Architecture
- Compute: Cloudflare Worker (Hono) — src/index.ts routes.
- Storage: D1 (marketing_drafts, utm_links, geo_visibility_checks, newsletter_subscribers, pinterest_queue).
- Cache/rate limits: KV (optional) for rate limiting GEO checks; not required for v1.
- Async: Queues (optional) for GEO checks; Cron triggers sufficient for v1.
- Scheduling: wrangler.toml crons (extend existing list).

## Costs / quotas (existing, no new spend)
- Cloudflare Workers free tier: 100k requests/day; cron included.
- D1 free tier: 5M reads/day, 100k writes/day, 5GB storage.
- KV free tier: 100k reads/day, 1k writes/day.
- Resend free tier: 3,000 emails/month (transactional only).
- Risk: GEO checks hitting external AI APIs may exceed free quotas; batch and cache; start with 10 queries/day.

## Implementation steps (on approval)
1. Apply migration 0007 (local then remote).
2. Add /api/go/:slug redirect + click counter in store.ts.
3. Add /api/admin/marketing-drafts routes (list/approve/reject).
4. Add cron branch for weekly draft generation + daily GEO check.
5. Add /admin UI section for approval queue.
6. Typecheck + dry-run + local smoke test.
7. Deploy only after Aviv's specific approval.

## Approval gates (required before each)
- Creating accounts or paid tiers: not allowed (existing quota only).
- Publishing any draft: Aviv's specific approval.
- Sending email to customers: Aviv's specific approval.

## Safety / compliance
- Human approval before publish/send.
- Respect platform terms (Pinterest/Instagram rate limits: 3 pins/day already).
- Consent + privacy: newsletter stores email with country; add consent timestamp.
- No fake testimonials or invented claims in generated drafts.