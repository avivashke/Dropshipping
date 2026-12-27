# QuietFold Q1 — Execution Status (27 Dec 2026, Muse direct execution)

Owner direction (27 Dec 11:29 IST): "for QuietFold too, do everything that's
needed" — free work proceeds; payment items are listed for the owner, not done.
Q1b (Freebuff) produced no commits and no status file; this file supersedes it.

## Deploy status — READ FIRST (updated 27 Dec 11:52 IST)

All code below is committed to GitHub main (commit 916cb676) and verified
locally (typecheck + 33/33 regression + local D1 migration test), but it is
**NOT live yet**: the repo's GitHub Actions deploy job has been failing since
at least 22 Dec (check-runs for the previous head 60c2f70 and for 916cb676
both fail in ~14s at the setup-node step, workflow line 21 `cache: npm`).
The live site was evidently deployed by another route in the Windows era.

- The one-line fix (remove `cache: npm` from .github/workflows/deploy.yml) is
  already applied in the ASUS working copy (~/quietfold-work) but cannot be
  pushed through the GitHub connector — the API rejects workflow-file
  changes (403, missing workflow scope).
- Unblock (either one, both are on the owner's 12:30 credentials checklist):
  1. GitHub SSH key on the ASUS → `git push` from ~/quietfold-work (carries
     the workflow fix AND the 9 staged binary images), or
  2. Cloudflare API token → `npx wrangler d1 migrations apply quietfold-db
     --remote && npx wrangler deploy` from ~/quietfold-work on the ASUS.
- Until then the live site still serves the previous build (verified
  27 Dec 11:47 IST: old robots.txt, old pins.json, seed activity rows live).

## Shipped in this pass (committed to main; goes live when the deploy unblocks)

1. **Canonical domain** — every public reference now points to
   https://quietfold.org: index.html canonical + JSON-LD, robots.txt
   (Sitemap + Host), sitemap.xml, llms.txt, wrangler.toml APP_URL, and the
   APP_URL fallbacks in pinterest/email/marketing services. Zero
   `quietfold.avivashke95.workers.dev` references remain in public code.
2. **Storefront honesty pass** (from the 27 Dec customer walk):
   - "AI Copy Studio" removed from desktop nav, mobile nav, footer, and the
     whole public #ai-studio section is gone from index.html.
   - Footer "Admin Dashboard" link removed.
   - Category filters: added **Wall Art** (print) and **Habits** buttons —
     all 13 live products are now reachable by filtering (Wall Art shows the
     5 Reset Wall products; the free checklist stays in its freebie section
     by design).
   - Free-shipping labels are synced from the real shipping config per
     visitor zone (US/UK/EU/CA/AU $45, IL $50, ROW $55) — banner, shipping
     bullets and estimator can no longer disagree.
   - "Save 41%" is now computed per edition (digital 41%, printed 31%) in the
     hero CTA, bundle banner, product badge, empty-cart button and cart
     progress text.
   - Print products no longer carry digital wording: cards show
     "Poster print · Unframed" / "Framed poster · Ready to hang" /
     "Set of 3 posters · Unframed" and "Printed & shipped to your door";
     quick-view shows a single Add to Cart for posters (no fake
     Digital/Printed editions); cart lines say "Poster print · Shipped".
   - Posters no longer render "1 pages · A4 & Letter" (print-aware meta;
     digital products now also use singular "1 page" correctly).
   - The "Recent Global Orders" feed: the 8 fabricated seed rows are deleted
     by migration 0008 and the section now hides itself when there are no
     real orders. Real orders still appear (checkout inserts real rows).
   - Support contact de-personalised: personal phone number and personal
     Gmail removed from the homepage, contact section, footer, chat header,
     mobile drawer, JSON-LD, terms and refunds pages. Support routes to the
     site's own contact form + in-page live chat (both land in the D1
     support desk). Privacy page still names the personal Gmail for data
     requests — see "Owner decisions" below.
3. **Pinterest readiness** — code was already complete (OAuth, D1 tokens,
   board auto-create, queue, 3×/day cron publisher). This pass:
   - pins.json rebuilt: 14 Reset Wall pins (6 designs × 2 angles + set +
     framed), all links on quietfold.org; 4 Gentle Weekly Reset pins kept
     with canonical links. New 1536×2304 pin images staged.
   - Seeder now honours each pin's own link + explicit pin keys (same-image
     pins no longer collide); Reset Wall boards mapped in PRODUCT_BOARDS.
   - Migration 0008 clears all un-posted queue rows so the queue re-seeds
     clean on first connect; posted-row links are canonicalised.
   - PINTEREST_CLIENT_ID/SECRET plumbing documented in .env.example /
     .dev.vars.example. Full plan: docs/PINTEREST_RESET_WALL_PLAN.md.
   - **Nothing is posted** — the publisher no-ops until a real token exists.
4. **Reset Wall products 04–06** — real storefront copy for 01–03/set/framed
   and staged product rows for 04–06 ($29, active=0) in migration 0008; their
   images are staged in the working copy (binary files — see "Pending").
5. **Printful completion script** — scripts/printful-sync-reset-wall.mjs
   (dry-run by default) creates, idempotently: posters 04–06 ($29), framed
   02–06 ($69), canvas 01–06 ($64), after printing in-account base prices.
   The set-of-3 stays a storefront bundle (no sync product by design).
6. **Etsy launch pack** — docs/ETSY_RESET_WALL_LAUNCH_PACK.md: 8 listings
   with titles/descriptions/tags, image order, pricing, policies, and the
   shop-setup checklist. Prepare-only; the shop is not opened.

## Verified
- `npm run typecheck` clean; `scripts/regression-draft-only.mjs` 33/33 PASS
  (local Worker + D1 with all migrations incl. 0008 applied).
- Migration 0008 verified against a local D1: seed activity rows = 0;
  reset-wall-04/05/06 present at $29 with active=0.
- Live-site checks are PENDING the deploy unblock above; the pre-deploy live
  state was re-verified as a customer on 27 Dec 11:47 IST (catalog, activity
  feed, robots, pins all still on the previous build).

## Pending / blocked (not code problems)
- **Binary images** (public/pins/reset-wall-01..06.png,
  public/images/reset-wall-04..06.png) are staged in the ASUS working copy
  (~/quietfold-work). The GitHub snapshot-push tool moves text only, so they
  deploy with the next full git push (owner's GitHub-key step) — until then
  designs 04–06 stay inactive and their pins link to /#shop.
- **Printful sync products** for 04–06/framed/canvas need a usable Printful
  API token: the existing token is a write-only Worker secret and cannot be
  read back. Run the script with a token (or paste one into the worker's
  future Printful wiring) to execute; it verifies base prices before setting
  retail prices.
- **Designs 04–06 activation** is one SQL update once images + Printful
  products exist (checklist in docs/PINTEREST_RESET_WALL_PLAN.md).
- Observed, out of scope: print products carry pdf_kind 'free', so the
  digital-edition path would attach the free checklist PDF. Real fix is
  Printful order wiring once a token is reachable.

## Owner decisions / payment items (NOT done — by design)
See the handoff report: Printful payment method (card), Etsy shop opening,
Pinterest developer-app creation, business support email decision, any paid
promotion.
