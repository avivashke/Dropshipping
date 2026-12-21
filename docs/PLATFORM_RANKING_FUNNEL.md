# Quietfold — Platform Ranking & Funnel (2026-12-21)

## Ranking (evidence-based; do not spread thin)
Ranked by fit for a calm printable-planner brand with a global audience, low budget, and draft-first workflow.

1. Pinterest (primary discovery) — already integrated (OAuth, boards, queue, 3 pins/day cron). Visual search, long content half-life, high intent for printables/planners. Evidence: existing Pinterest v5 engine in src/services/pinterest.ts; pins.json 28 entries; PRODUCT_BOARDS defined.
2. Instagram (Reels + Stories) — visual brand building, short-form discovery; pairs with Pinterest. Draft-only channel concept in INSTAGRAM_AI_INFLUENCER_DRAFTS.md.
3. Email (owned channel) — highest conversion and repeat revenue; newsletter endpoint exists (/api/newsletter); daily digest cron exists. Build list from free checklist lead magnet.
4. TikTok (secondary, low effort) — reuse Reels scripts; only if capacity allows. Do not create separate content.
5. SEO/GEO on own site (quietfold.avivashke95.workers.dev) — compounding, low cost; robots/sitemap/llms.txt/JSON-LD done this turn.
6. Etsy (marketplace, secondary SEO) — already referenced in SEO.md for the Gentle kit; good for incremental demand but adds a second storefront to maintain. Defer until v1 sells.
7. Not now: Facebook ads, YouTube, LinkedIn, Twitter/X, Reddit (high effort or low fit for this niche), affiliate networks (needs volume first).

## Funnel: discovery -> product page -> email capture -> checkout -> delivery -> review/repeat/referral

Step 1 Discovery
- Channels: Pinterest pins (primary), Instagram Reels/Stories, TikTok reuse, SEO/GEO.
- Asset: pin image + title + description + alt text + UTM link to #shop.
- Metric: impressions, saves, outbound clicks, CTR to site.

Step 2 Product page
- Entry: homepage #shop grid, quick-view modal, free checklist section.
- Metric: product views, add-to-cart rate, time on page, bounce.

Step 3 Email capture
- Asset: free 2-page Reset Checklist in exchange for email (/api/newsletter); returns instant A4+Letter links.
- Metric: email capture rate, subscriber count, lead magnet downloads.

Step 4 Checkout
- Flow: cart drawer -> /api/checkout (server-side pricing) -> PayPal order creation -> approve URL -> /api/paypal/return -> capture -> redirect success.
- Metric: checkout start rate, checkout completion rate, cart abandonment, payment approval rate.

Step 5 Delivery
- Digital: signed download token, A4+Letter PDFs, email with links, My Orders portal.
- Print: order_items recorded, status processing, tracking email on dispatch.
- Metric: delivery success rate, download rate, support tickets.

Step 6 Review / repeat / referral
- Post-purchase email asks for review (manual for now); repeat via new products (variant 2, bundles); referral via shareable pin links + UTM.
- Metric: repeat purchase rate, referral clicks, review count, NPS (future).

## KPI targets (initial, to be validated)
- Pinterest: 1,000 impressions/pin in first 30 days; 1% outbound CTR.
- Email capture: 3-5% of visitors.
- Checkout completion: 40%+ of checkout starts.
- Repeat purchase: 10%+ within 90 days.

## Notes
- All publishing to Pinterest/Instagram/storefront requires Aviv's specific approval.
- Draft product remains isolated until approved.