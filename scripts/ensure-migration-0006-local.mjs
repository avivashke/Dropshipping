// Dev-only helper: ensure the pinterest_queue.alt_text column exists locally.
// Safe to run repeatedly. Does NOT touch remote/live databases.
// Usage: node scripts/ensure-migration-0006-local.mjs   (or: npm run db:ensure-0006-local)
import { execSync } from 'node:child_process';

const DB = 'quietfold-db';

function wrangler(cmd) {
  return execSync(`npx wrangler ${cmd}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

// 1. Inspect current columns
let output = '';
try {
  output = wrangler(`d1 execute ${DB} --local --command "PRAGMA table_info(pinterest_queue);"`);
} catch (e) {
  output = (e.stdout || '') + (e.stderr || '');
}
const hasAlt = /"name":\s*"alt_text"/.test(output);

if (hasAlt) {
  console.log('OK: pinterest_queue.alt_text already exists. Nothing to do.');
  process.exit(0);
}

// 2. Add the column (guard above prevents duplicate-column errors)
console.log('Adding pinterest_queue.alt_text column (local only)...');
try {
  const out = wrangler(`d1 execute ${DB} --local --command "ALTER TABLE pinterest_queue ADD COLUMN alt_text TEXT;"`);
  console.log(out.trim());
  console.log('Done: alt_text column added locally.');
} catch (e) {
  console.error((e.stdout || '') + (e.stderr || ''));
  process.exit(1);
}
