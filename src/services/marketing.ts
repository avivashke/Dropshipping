import type { Env } from '../types';
import { DEFAULT_PRODUCTS, getProduct } from './catalog';
import { generateMarketingKit } from './ai';

export interface MarketingDraftRow {
  id: string;
  channel: string;
  product_slug: string | null;
  title: string;
  body: string;
  image_path: string | null;
  link_url: string | null;
  status: string;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UtmLinkRow {
  id: string;
  slug: string;
  destination_url: string;
  source: string;
  medium: string | null;
  campaign: string | null;
  clicks: number;
  created_at: string;
}

export interface GeoCheckRow {
  id: string;
  query: string;
  engine: string;
  cited: number;
  snippet: string | null;
  checked_at: string;
}

const VALID_CHANNELS = new Set(['pinterest', 'instagram', 'seo', 'email']);
const VALID_STATUSES = new Set(['draft', 'approved', 'published', 'rejected']);

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
}

export async function listMarketingDrafts(
  env: Env,
  filters?: { channel?: string; status?: string; productSlug?: string; limit?: number }
): Promise<MarketingDraftRow[]> {
  const limit = Math.min(200, Math.max(1, filters?.limit ?? 50));
  const clauses: string[] = [];
  const binds: unknown[] = [];
  if (filters?.channel) {
    clauses.push('channel = ?');
    binds.push(filters.channel);
  }
  if (filters?.status) {
    clauses.push('status = ?');
    binds.push(filters.status);
  }
  if (filters?.productSlug) {
    clauses.push('product_slug = ?');
    binds.push(filters.productSlug);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  try {
    const stmt = env.DB.prepare(
      `SELECT * FROM marketing_drafts ${where} ORDER BY created_at DESC LIMIT ?`
    ).bind(...binds, limit);
    const res = await stmt.all<MarketingDraftRow>();
    return res.results || [];
  } catch {
    return [];
  }
}

export async function getMarketingDraft(env: Env, id: string): Promise<MarketingDraftRow | null> {
  try {
    return await env.DB.prepare('SELECT * FROM marketing_drafts WHERE id = ?').bind(id).first<MarketingDraftRow>();
  } catch {
    return null;
  }
}

export interface CreateDraftInput {
  channel: string;
  productSlug?: string | null;
  title: string;
  body: string;
  imagePath?: string | null;
  linkUrl?: string | null;
  status?: string;
}

export async function createMarketingDraft(env: Env, input: CreateDraftInput): Promise<MarketingDraftRow> {
  const channel = VALID_CHANNELS.has(input.channel) ? input.channel : 'seo';
  const status = input.status && VALID_STATUSES.has(input.status) ? input.status : 'draft';
  const id = newId('md');
  await env.DB.prepare(
    `INSERT INTO marketing_drafts (id, channel, product_slug, title, body, image_path, link_url, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      channel,
      input.productSlug || null,
      input.title.slice(0, 200),
      input.body,
      input.imagePath || null,
      input.linkUrl || null,
      status
    )
    .run();
  const row = await getMarketingDraft(env, id);
  if (!row) throw new Error('Failed to create marketing draft.');
  return row;
}

export async function updateDraftStatus(
  env: Env,
  id: string,
  status: string,
  approvedBy?: string | null
): Promise<MarketingDraftRow | null> {
  if (!VALID_STATUSES.has(status)) return null;
  const approvedAt = status === 'approved' ? "datetime('now')" : 'approved_at';
  await env.DB.prepare(
    `UPDATE marketing_drafts
     SET status = ?, approved_by = COALESCE(?, approved_by),
         approved_at = ${status === 'approved' ? "datetime('now')" : 'approved_at'},
         updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(status, approvedBy || null, id)
    .run();
  return getMarketingDraft(env, id);
}

export async function deleteMarketingDraft(env: Env, id: string): Promise<boolean> {
  try {
    const res = await env.DB.prepare('DELETE FROM marketing_drafts WHERE id = ?').bind(id).run();
    return (res.meta?.changes || 0) > 0;
  } catch {
    return false;
  }
}

export async function generateMarketingDrafts(
  env: Env,
  options?: { productSlug?: string; channels?: string[]; origin?: string; draftOnly?: boolean }
): Promise<{ created: number; ids: string[] }> {
  // Draft-only guard: this function only ever creates 'draft' rows.
  // It never publishes, sends, or posts. draftOnly defaults to true.
  const draftOnly = options?.draftOnly !== false;
  if (!draftOnly) {
    throw new Error('generateMarketingDrafts is draft-only; publishing is not allowed.');
  }
  const origin = (options?.origin || env.APP_URL || 'https://quietfold.avivashke95.workers.dev').replace(/\/+$/, '');
  const channels = (options?.channels || ['pinterest', 'instagram', 'seo']).filter((c) => VALID_CHANNELS.has(c));
  const products =
    options?.productSlug
      ? [getProduct(options.productSlug, DEFAULT_PRODUCTS)].filter(Boolean)
      : DEFAULT_PRODUCTS.filter((p) => !p.draft);

  const ids: string[] = [];
  for (const product of products) {
    if (!product) continue;
    const { kit } = await generateMarketingKit(
      {
        productName: product.name,
        productSummary: product.summary,
        targetAudience: product.goodFor.join(', '),
        targetMarket: 'Global (US, UK, EU, AU)',
        tone: 'Calm editorial & high-converting',
        contentType: 'full_kit',
        priceDisplay: `$${(product.priceUsdCents / 100).toFixed(0)}`,
      },
      env
    );

    const linkUrl = `${origin}/?utm_source=marketing&utm_medium=organic&utm_campaign=${encodeURIComponent(product.slug)}#shop`;

    for (const channel of channels) {
      let title = '';
      let body = '';
      let imagePath: string | null = product.imageUrl || null;
      if (channel === 'pinterest') {
        title = kit.headline.slice(0, 100);
        body = kit.ads.pinterestPin.slice(0, 800);
      } else if (channel === 'instagram') {
        title = kit.headline.slice(0, 120);
        body = `${kit.subheadline}\n\n${kit.productDescription}\n\n${kit.ads.metaPrimary}`;
      } else if (channel === 'seo') {
        title = kit.seoGeo.seoTitle.slice(0, 120);
        body = `${kit.seoGeo.metaDescription}\n\n${kit.seoGeo.geoSummary}\n\nKeywords: ${kit.seoGeo.targetKeywords.join(', ')}`;
      } else {
        title = kit.headline.slice(0, 120);
        body = kit.productDescription;
      }

      const draft = await createMarketingDraft(env, {
        channel,
        productSlug: product.slug,
        title: title || product.name,
        body,
        imagePath,
        linkUrl,
        status: 'draft',
      });
      ids.push(draft.id);
    }
  }

  return { created: ids.length, ids };
}

// ---------- UTM links ----------

export async function listUtmLinks(env: Env, limit = 100): Promise<UtmLinkRow[]> {
  try {
    const res = await env.DB.prepare('SELECT * FROM utm_links ORDER BY created_at DESC LIMIT ?').bind(limit).all<UtmLinkRow>();
    return res.results || [];
  } catch {
    return [];
  }
}

export async function getUtmLinkBySlug(env: Env, slug: string): Promise<UtmLinkRow | null> {
  try {
    return await env.DB.prepare('SELECT * FROM utm_links WHERE slug = ?').bind(slug).first<UtmLinkRow>();
  } catch {
    return null;
  }
}

export interface CreateUtmLinkInput {
  slug: string;
  destinationUrl: string;
  source: string;
  medium?: string | null;
  campaign?: string | null;
}

export async function createUtmLink(env: Env, input: CreateUtmLinkInput): Promise<UtmLinkRow> {
  const id = newId('utm');
  const slug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 80);
  await env.DB.prepare(
    `INSERT INTO utm_links (id, slug, destination_url, source, medium, campaign)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(id, slug, input.destinationUrl, input.source, input.medium || null, input.campaign || null)
    .run();
  const row = await getUtmLinkBySlug(env, slug);
  if (!row) throw new Error('Failed to create UTM link.');
  return row;
}

export async function incrementUtmClick(env: Env, slug: string): Promise<void> {
  try {
    await env.DB.prepare('UPDATE utm_links SET clicks = clicks + 1 WHERE slug = ?').bind(slug).run();
  } catch {
    // ignore
  }
}

// ---------- GEO visibility checks ----------

export async function listGeoChecks(env: Env, limit = 100): Promise<GeoCheckRow[]> {
  try {
    const res = await env.DB.prepare('SELECT * FROM geo_visibility_checks ORDER BY checked_at DESC LIMIT ?').bind(limit).all<GeoCheckRow>();
    return res.results || [];
  } catch {
    return [];
  }
}

export async function recordGeoCheck(
  env: Env,
  input: { query: string; engine: string; cited?: boolean; snippet?: string | null }
): Promise<GeoCheckRow> {
  const id = newId('geo');
  await env.DB.prepare(
    `INSERT INTO geo_visibility_checks (id, query, engine, cited, snippet)
     VALUES (?, ?, ?, ?, ?)`
  )
    .bind(id, input.query.slice(0, 300), input.engine, input.cited ? 1 : 0, input.snippet || null)
    .run();
  const row = await env.DB.prepare('SELECT * FROM geo_visibility_checks WHERE id = ?').bind(id).first<GeoCheckRow>();
  if (!row) throw new Error('Failed to record GEO check.');
  return row;
}
