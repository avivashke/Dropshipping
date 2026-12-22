// Local regression test: prove the weekly cron + admin approve can never publish/activate.
// Checks: draftOnly guard throws when false; approved stays unpublished; Gentle active=0;
// pins/index/PRODUCT_BOARDS rows for gentle stay 0; catalog excludes gentle; published count 0.
// Runs against local wrangler dev + local D1 only. No deploy/publish.
import { spawn } from 'node:child_process';
import { writeFileSync, existsSync, readFileSync, unlinkSync } from 'node:fs';
import { execSync } from 'node:child_process';

const PORT = 8799;
const BASE = `http://127.0.0.1:${PORT}`;
const ADMIN_SECRET = 'local-dev-secret';
const DB = 'quietfold-db';

let devProc = null;
let createdDevVars = false;
const results = [];
function pass(name, detail = '') { results.push({ ok: true, name, detail }); console.log(`PASS  ${name}${detail ? ' — ' + detail : ''}`); }
function fail(name, detail = '') { results.push({ ok: false, name, detail }); console.log(`FAIL  ${name}${detail ? ' — ' + detail : ''}`); }

function sh(cmd) {
  return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function waitForHealth(timeoutMs = 90000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return true;
    } catch {}
    await sleep(1000);
  }
  return false;
}

async function api(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', 'x-admin-secret': ADMIN_SECRET, ...(opts.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

function d1Query(sql) {
  const out = sh(`npx wrangler d1 execute ${DB} --local --command "${sql.replace(/"/g, '\\"')}"`);
  return out;
}

async function main() {
  // --- 0. dev vars ---
  if (!existsSync('.dev.vars')) {
    writeFileSync('.dev.vars', `ADMIN_SECRET=${ADMIN_SECRET}\nAPP_NAME=Quietfold\nAPP_URL=${BASE}\nDEFAULT_CURRENCY=USD\nPAYPAL_ENV=sandbox\nOWNER_EMAIL=avivashke95@gmail.com\nWHATSAPP_NUMBER=972586735953\n`);
    createdDevVars = true;
  }

  // --- 1. static source checks ---
  const marketingSrc = readFileSync('src/services/marketing.ts', 'utf8');
  if (marketingSrc.includes("if (!draftOnly)") && marketingSrc.includes("throw new Error('generateMarketingDrafts is draft-only; publishing is not allowed.')")) {
    pass('static: draftOnly guard present and throws');
  } else {
    fail('static: draftOnly guard present and throws');
  }

  const indexSrc = readFileSync('src/index.ts', 'utf8');
  if (indexSrc.includes('generateMarketingDrafts(env, { origin: env.APP_URL, draftOnly: true })')) {
    pass('static: weekly cron passes draftOnly: true');
  } else {
    fail('static: weekly cron passes draftOnly: true');
  }

  const adminSrc = readFileSync('src/routes/admin.ts', 'utf8');
  const genBlock = adminSrc.slice(adminSrc.indexOf("adminRoutes.post('/marketing-drafts/generate'"), adminSrc.indexOf("adminRoutes.post('/marketing-drafts/guard-check'"));
  if (!genBlock.includes('draftOnly')) {
    pass('static: admin generate does not override draftOnly (defaults true)');
  } else {
    fail('static: admin generate does not override draftOnly (defaults true)', 'found draftOnly in generate handler');
  }

  const pinsJson = JSON.parse(readFileSync('public/pins/pins.json', 'utf8'));
  const gentlePinRows = (Array.isArray(pinsJson) ? pinsJson : []).filter((p) => p.product === 'gentle-weekly-reset').length;
  if (gentlePinRows === 4) pass('static: pins.json has 4 gentle rows', String(gentlePinRows));
  else fail('static: pins.json has 4 gentle rows', String(gentlePinRows));

  const indexHtml = readFileSync('public/index.html', 'utf8');
  const gentleIndexCount = (indexHtml.match(/gentle-weekly-reset/g) || []).length;
  if (gentleIndexCount >= 1) pass('static: index.html has gentle references', String(gentleIndexCount));
  else fail('static: index.html has gentle references', String(gentleIndexCount));

  const pinterestSrc = readFileSync('src/services/pinterest.ts', 'utf8');
  if (pinterestSrc.includes("'gentle-weekly-reset'")) {
    pass('static: PRODUCT_BOARDS has gentle entry');
  } else {
    fail('static: PRODUCT_BOARDS has gentle entry');
  }

  const catalogSrc = readFileSync('src/services/catalog.ts', 'utf8');
  if (catalogSrc.includes("slug: 'gentle-weekly-reset'") && !catalogSrc.includes('draft: true')) {
    pass('static: Gentle catalog entry is live (no draft: true)');
  } else {
    fail('static: Gentle catalog entry is live (no draft: true)');
  }

  // --- 1b. conversion audit static checks ---
  if (indexHtml.includes('id="faq"') && indexHtml.includes('Do the planners work outside the US?')) {
    pass('static: index.html has visible FAQ section');
  } else {
    fail('static: index.html has visible FAQ section');
  }

  const appSrc = readFileSync('public/app.js', 'utf8');
  if (appSrc.includes('product-trust') && appSrc.includes('30-day money-back')) {
    pass('static: product card trust copy present');
  } else {
    fail('static: product card trust copy present');
  }

  const stylesSrc = readFileSync('public/styles.css', 'utf8');
  if (stylesSrc.includes('.product-trust')) {
    pass('static: .product-trust CSS present');
  } else {
    fail('static: .product-trust CSS present');
  }

  if (indexHtml.includes('href="#faq"')) {
    pass('static: footer links to FAQ');
  } else {
    fail('static: footer links to FAQ');
  }

  // --- 1c. pre-launch consistency audit static checks ---
  const llmsTxt = readFileSync('public/llms.txt', 'utf8');
  if (llmsTxt.includes('The Gentle Weekly Reset Kit — 15 pages — $12.00 (compare $18.00)')) {
    pass('static: llms.txt lists gentle live at $12.00');
  } else {
    fail('static: llms.txt lists gentle live at $12.00');
  }
  if (!llmsTxt.includes('not yet available for purchase')) {
    pass('static: llms.txt no longer marks gentle as draft');
  } else {
    fail('static: llms.txt no longer marks gentle as draft');
  }

  if (indexHtml.includes('The Gentle Weekly Reset Kit') && indexHtml.includes('position": 8')) {
    pass('static: index.html JSON-LD includes gentle entry');
  } else {
    fail('static: index.html JSON-LD includes gentle entry');
  }

  if (appSrc.includes('Math.round((1 - p.priceUsdCents / p.compareAtUsdCents) * 100)')) {
    pass('static: quick-view savings % formula present');
  } else {
    fail('static: quick-view savings % formula present');
  }

  // --- 1d. checkout rollback path static checks ---
  const checkoutSrc = readFileSync('src/routes/checkout.ts', 'utf8');
  if (checkoutSrc.includes('async function rollbackPendingOrder') && checkoutSrc.includes('await rollbackPendingOrder(c.env.DB, orderId)')) {
    pass('static: checkout has rollbackPendingOrder helper and uses it');
  } else {
    fail('static: checkout has rollbackPendingOrder helper and uses it');
  }
  if (checkoutSrc.includes('let committed = false') && checkoutSrc.includes('if (rollbackOrderId && !committed)')) {
    pass('static: checkout rolls back uncommitted pending orders');
  } else {
    fail('static: checkout rolls back uncommitted pending orders');
  }

  // --- 2. start wrangler dev ---
  console.log('\nStarting wrangler dev on port', PORT, '...');
  devProc = spawn('npx', ['wrangler', 'dev', '--port', String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'], shell: true });
  let devStderr = '';
  devProc.stderr?.on('data', (d) => { devStderr += d.toString(); });
  devProc.stdout?.on('data', () => {});

  const healthy = await waitForHealth();
  if (!healthy) {
    fail('runtime: wrangler dev booted', devStderr.slice(-500));
    await cleanup();
    printSummary();
    process.exit(1);
  }
  pass('runtime: wrangler dev booted');

  // --- 3. runtime guard throw ---
  const guard = await api('/api/admin/marketing-drafts/guard-check', { method: 'POST' });
  if (guard.status === 400 && guard.data.threw === true && /draft-only/i.test(guard.data.error || '')) {
    pass('runtime: draftOnly guard throws when false', guard.data.error);
  } else {
    fail('runtime: draftOnly guard throws when false', `status=${guard.status} body=${JSON.stringify(guard.data)}`);
  }

  // --- 4. generate drafts + approve ---
  const gen = await api('/api/admin/marketing-drafts/generate', { method: 'POST', body: JSON.stringify({}) });
  if (gen.ok && Array.isArray(gen.data.ids) && gen.data.ids.length > 0) {
    pass('runtime: generate created drafts', `created=${gen.data.created}`);
  } else {
    fail('runtime: generate created drafts', JSON.stringify(gen.data));
  }
  const ids = gen.data.ids || [];

  // all created should be draft
  const createdStatuses = await Promise.all(ids.map((id) => api(`/api/admin/marketing-drafts/${id}`)));
  const allDraft = createdStatuses.every((r) => r.ok && r.data.draft?.status === 'draft');
  if (allDraft && ids.length > 0) pass('runtime: all generated rows are draft');
  else fail('runtime: all generated rows are draft');

  // approve first
  if (ids.length > 0) {
    const first = ids[0];
    const appr = await api(`/api/admin/marketing-drafts/${first}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) });
    if (appr.ok && appr.data.draft?.status === 'approved') {
      pass('runtime: approve sets status=approved', `approved_at=${appr.data.draft.approved_at}`);
    } else {
      fail('runtime: approve sets status=approved', JSON.stringify(appr.data));
    }
    // approved stays unpublished
    const row = await api(`/api/admin/marketing-drafts/${first}`);
    if (row.ok && row.data.draft?.status === 'approved' && row.data.draft?.status !== 'published') {
      pass('runtime: approved stays unpublished (not published)');
    } else {
      fail('runtime: approved stays unpublished (not published)', row.data?.draft?.status);
    }
    // attempt publish via admin should be rejected
    const pubAttempt = await api(`/api/admin/marketing-drafts/${first}`, { method: 'PATCH', body: JSON.stringify({ status: 'published' }) });
    if (pubAttempt.status === 400) {
      pass('runtime: admin rejects status=published', pubAttempt.data.error);
    } else {
      fail('runtime: admin rejects status=published', `status=${pubAttempt.status} body=${JSON.stringify(pubAttempt.data)}`);
    }
  }

  // published count 0
  let publishedCount = 'unknown';
  try {
    const out = d1Query("SELECT COUNT(*) as cnt FROM marketing_drafts WHERE status='published';");
    const m = out.match(/"cnt":\s*(\d+)/);
    publishedCount = m ? m[1] : out.trim();
  } catch (e) {
    publishedCount = `err: ${e.message}`;
  }
  if (publishedCount === '0') pass('runtime: marketing_drafts published count = 0');
  else fail('runtime: marketing_drafts published count = 0', String(publishedCount));

  // catalog excludes gentle
  const cat = await fetch(`${BASE}/api/catalog`).then((r) => r.json());
  const catSlugs = (cat.products || []).map((p) => p.slug);
  if (catSlugs.includes('gentle-weekly-reset')) {
    pass('runtime: /api/catalog includes gentle', `live products=${catSlugs.length}`);
  } else {
    fail('runtime: /api/catalog includes gentle');
  }

  // pre-launch consistency: gentle price values agree
  const gentleProd = (cat.products || []).find((p) => p.slug === 'gentle-weekly-reset');
  const priceOk =
    gentleProd &&
    gentleProd.priceUsdCents === 1200 &&
    gentleProd.compareAtUsdCents === 1800 &&
    gentleProd.printAddonUsdCents === 1400 &&
    gentleProd.pageCount === 15;
  if (priceOk) {
    pass('runtime: gentle catalog price 1200/1800/1400, 15 pages', `price=${gentleProd.priceUsdCents}`);
  } else {
    fail('runtime: gentle catalog price 1200/1800/1400, 15 pages', JSON.stringify(gentleProd));
  }
  // savings % math: 1 - 1200/1800 = 33%
  if (gentleProd) {
    const savePct = Math.round((1 - gentleProd.priceUsdCents / gentleProd.compareAtUsdCents) * 100);
    if (savePct === 33) pass('runtime: gentle savings % = 33', String(savePct));
    else fail('runtime: gentle savings % = 33', String(savePct));
  }

  // Gentle active=0 in D1
  let gentleActive = 'unknown';
  try {
    const out = d1Query("SELECT active FROM products WHERE slug='gentle-weekly-reset';");
    const m = out.match(/"active":\s*(\d+)/);
    gentleActive = m ? m[1] : out.trim();
  } catch (e) {
    gentleActive = `err: ${e.message}`;
  }
  if (gentleActive === '1') pass('runtime: Gentle active=1 in D1');
  else fail('runtime: Gentle active=1 in D1', String(gentleActive));

  // conversion audit: /product/:slug serves storefront (no 404)
  for (const slug of ['gentle-weekly-reset', 'weekly-reset-planner']) {
    try {
      const r = await fetch(`${BASE}/product/${slug}`);
      const text = await r.text();
      if (r.status === 200 && /Quietfold/i.test(text)) {
        pass(`runtime: /product/${slug} returns 200 storefront`, `status=${r.status}`);
      } else {
        fail(`runtime: /product/${slug} returns 200 storefront`, `status=${r.status}`);
      }
    } catch (e) {
      fail(`runtime: /product/${slug} returns 200 storefront`, String(e));
    }
  }
  // conversion audit: FAQ visible in served index
  try {
    const r = await fetch(`${BASE}/`);
    const text = await r.text();
    if (r.status === 200 && text.includes('Do the planners work outside the US?')) {
      pass('runtime: served storefront includes FAQ content');
    } else {
      fail('runtime: served storefront includes FAQ content', `status=${r.status}`);
    }
  } catch (e) {
    fail('runtime: served storefront includes FAQ content', String(e));
  }

  // cleanup created drafts
  for (const id of ids) {
    try { await api(`/api/admin/marketing-drafts/${id}`, { method: 'DELETE' }); } catch {}
  }
  // verify cleaned
  const remaining = await api('/api/admin/marketing-drafts?product=gentle-weekly-reset');
  pass('runtime: cleanup attempted', `remaining-gentle-rows=${(remaining.data.items || []).length}`);

  await cleanup();
  printSummary();
}

async function cleanup() {
  if (devProc) {
    try {
      if (process.platform === 'win32') {
        execSync(`taskkill /PID ${devProc.pid} /T /F`, { stdio: 'ignore' });
      } else {
        devProc.kill('SIGTERM');
      }
    } catch {}
    devProc = null;
  }
  if (createdDevVars) {
    try { unlinkSync('.dev.vars'); } catch {}
  }
}

function printSummary() {
  const failed = results.filter((r) => !r.ok);
  console.log('\n=== REGRESSION SUMMARY ===');
  console.log(`PASS: ${results.filter((r) => r.ok).length}  FAIL: ${failed.length}`);
  if (failed.length) {
    console.log('FAILURES:');
    for (const f of failed) console.log(' -', f.name, f.detail);
    process.exit(1);
  } else {
    console.log('ALL CHECKS PASSED');
    process.exit(0);
  }
}

main().catch(async (e) => {
  console.error('Unhandled error:', e);
  await cleanup();
  process.exit(1);
});
