# Commit Manifest — Gentle Weekly Reset Kit (UNCOMMITTED, do not stage/commit yet)

**Branch:** `main` · **Status:** No commits, pushes, deploys, or publishes performed. This file is prep only.

## 1. Git status before this manifest
- Modified (4): `src/routes/store.ts`, `src/services/catalog.ts`, `src/services/pdf/products.ts`, `src/types.ts`
- Untracked top-level entries (9): `migrations/0005_gentle_weekly_reset_draft.sql`, `products/`, `public/images/gentle-weekly-reset.jpg`, `public/pins/gentle-weekly-reset-1..4.png` (4), `scripts/generate-gentle-weekly-reset.mjs`, `scripts/generate-gentle-weekly-reset-pins.py`
- Total uncommitted: 13 (4 modified + 9 untracked entries; `products/` holds many files).

## 2. Logical commit units (proposed; NOT staged)

### Unit 1 — Core code (feature, types, renderer, catalog, store filter)
Paths:
- `src/types.ts`
- `src/services/pdf/products.ts`
- `src/services/catalog.ts`
- `src/routes/store.ts`
Proposed message:
`feat: add draft Gentle Weekly Reset Kit product (types, PDF renderer, catalog entry, store filter)`

### Unit 2 — Database migration (draft, active=0)
Paths:
- `migrations/0005_gentle_weekly_reset_draft.sql`
Proposed message:
`feat: add migration for gentle-weekly-reset (draft, active=0)`

### Unit 3 — Print PDFs + generator
Paths:
- `products/gentle-weekly-reset/print/gentle-weekly-reset-a4.pdf`
- `products/gentle-weekly-reset/print/gentle-weekly-reset-letter.pdf`
- `scripts/generate-gentle-weekly-reset.mjs`
Proposed message:
`feat: add Gentle Weekly Reset printable PDFs (A4 + US Letter, 15 pp) and generator`

### Unit 4 — Listing, social, pins-ready, checklists, approval pack, SEO, variant plan, manifest
Paths:
- `products/gentle-weekly-reset/LISTING_DRAFT.md`
- `products/gentle-weekly-reset/SOCIAL_LAUNCH_POSTS.md`
- `products/gentle-weekly-reset/source/layout.html`
- `products/gentle-weekly-reset/source/data.json`
- `products/gentle-weekly-reset/pins-ready.json`
- `products/gentle-weekly-reset/LAUNCH_CHECKLIST.md`
- `products/gentle-weekly-reset/APPROVAL_PACK.md`
- `products/gentle-weekly-reset/SEO.md`
- `products/gentle-weekly-reset/SECOND_VARIANT_PLAN.md`
- `products/gentle-weekly-reset/COMMIT_MANIFEST.md`
Proposed message:
`docs: add Gentle Weekly Reset listing, social posts, pins-ready, launch checklist, approval pack, SEO audit, variant plan, commit manifest`

### Unit 5 — Mockups + storefront image
Paths:
- `products/gentle-weekly-reset/mockups/mockup-1-fridge.png` (and `-web.jpg`, `.jpg`)
- `products/gentle-weekly-reset/mockups/mockup-2-flatlay.png` (and `-web.jpg`, `.jpg`)
- `products/gentle-weekly-reset/mockups/mockup-3-living.png` (and `-web.jpg`, `.jpg`)
- `public/images/gentle-weekly-reset.jpg`
Proposed message:
`assets: add Gentle Weekly Reset mockups and storefront image`

### Unit 6 — Pin images (draft, NOT merged into pins.json) + generator
Paths:
- `public/pins/gentle-weekly-reset-1.png`
- `public/pins/gentle-weekly-reset-2.png`
- `public/pins/gentle-weekly-reset-3.png`
- `public/pins/gentle-weekly-reset-4.png`
- `scripts/generate-gentle-weekly-reset-pins.py`
Proposed message:
`assets: add Gentle Weekly Reset 1000x1500 pin PNGs (draft, not merged into pins.json)`

## 3. Should NOT be committed (names only)
- Secrets: none found. `.dev.vars` / `.env` are gitignored and not present. `.env.example` is a safe template (commit OK).
- Generated/regenerable (optional, large): print PDFs (Unit 3) and pin PNGs (Unit 6) can be regenerated via their scripts; commit only if you want them in repo.
- Large binaries: mockup PNGs/JPGs (Unit 5) ~hundreds of KB each; consider Git LFS or exclude.
- Runtime/build artifacts: `node_modules/`, `.wrangler/`, `dist/` (already ignored).
- Anything under `public/pins/pins.json` and `public/index.html`: no changes made; do not stage edits there (none exist).

## 4. .gitignore gaps (noted, not fixed)
- No ignore for `*.pdf`, `*.png`, `*.jpg` — generated assets are currently untracked and would be committed if staged. Decide per-unit.
- No ignore for `products/` or `mockups/` — intentional (deliverables live there).
- `.env` / `.dev.vars` already ignored; keep real values out of commits.
- Suggested (optional): add `scratchpad/` if temp renders are stored in-repo (currently in system temp, OK).

## 5. Safety checks (verified)
- `public/pins/pins.json`: 0 `gentle-weekly` entries (unchanged).
- `public/index.html`: 0 `gentle-weekly` entries (unchanged).
- Product still draft: `draft: true` in `src/services/catalog.ts`; `active = 0` in migration.
- No staging, commit, push, deploy, publish, spend, or contact performed.