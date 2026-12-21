# Quietfold — SEO & GEO Audit (2026-12-21)

## Scope and limits
- No publishing, deploy, push, or spend performed.
- Draft/inactive product "The Gentle Weekly Reset Kit" stays isolated (`draft: true`, `active = 0`); it is mentioned in `llms.txt` as not yet buyable.
- Changes below are local files ready for the next deploy.

## Audit summary (before)
- No `robots.txt`, no `sitemap.xml`, no `llms.txt`.
- Single JSON-LD `Store` block only; no Organization, WebSite, ItemList, FAQPage.
- Meta: title + description + OG basic; no canonical, robots, twitter card, OG image dims/alt/locale.
- `/api/*` already returns `X-Robots-Tag: noindex, nofollow` (good).
- Legal pages reachable at `/terms`, `/privacy`, `/refunds` (good).
- SPA hash routes mean no per-product URLs; product discovery relies on on-page content + ItemList JSON-LD.

## Prioritised actions (impact / effort)

### High impact, low effort — DONE
1. `public/robots.txt` — allow all crawlers incl. AI answer engines (GPTBot, ClaudeBot, PerplexityBot, Google-Extended, etc.); disallow `/api/` and `/admin`; point to sitemap.
2. `public/sitemap.xml` — homepage + 3 legal pages; image sitemap entry for hero.
3. `public/llms.txt` — entity clarity for AI answer engines: what Quietfold sells, 7 live products with prices, formats, policies, key pages, contact, and a note that the draft kit is not buyable.
4. `public/index.html` head — canonical, robots, twitter card, OG image dims/alt/locale/site_name, and JSON-LD: Organization, WebSite, ItemList (7 products), FAQPage (4 Q&A).

### Medium impact, medium effort — DONE (partial)
5. Meta descriptions already within limits (title 106 chars on Gentle kit; site title shorter). No change needed for homepage.
6. Internal linking: footer already links shop/shipping/freebie/AI/orders/contact + legal. Added structured data ItemList linking product names to `#shop`.

### High impact, higher effort — NOT YET (spec only)
7. Per-product landing pages (real URLs instead of hash routes) for indexable product pages and richer structured data (Product + Offer + Review placeholder). Requires routing work in Hono + template; deferred to marketing software spec.
8. Server-rendered product metadata for crawlers. Deferred.
9. GEO content pages (guides: "how to plan a week", "Sunday reset routine") citable by AI engines. Deferred to content plan.

## Files changed
- `public/robots.txt` (new)
- `public/sitemap.xml` (new)
- `public/llms.txt` (new)
- `public/index.html` (meta + JSON-LD)

## Verification
- `npm run typecheck`: 0 errors.
- `npm run dry-run`: 62 assets (was 59; +3 new files), no deploy.
- JSON-LD validated by visual inspection of brackets/commas.
- robots.txt disallows `/api/` and `/admin`; sitemap lists only public pages.
- Draft isolation unchanged: `draft: true` = 1, `active = 0` = 1, gentle-weekly in pins.json/index.html/PRODUCT_BOARDS = 0.