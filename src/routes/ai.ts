import { Hono } from 'hono';
import type { Env } from '../types';
import { generateMarketingKit } from '../services/ai';
import { formatMoney, getProduct, loadProductsFromDb } from '../services/catalog';

export const aiRoutes = new Hono<{ Bindings: Env }>();

aiRoutes.post('/ai/generate', async (c) => {
  try {
    const body = (await c.req.json()) as {
      productSlug?: string;
      customProductName?: string;
      customSummary?: string;
      targetAudience?: string;
      targetMarket?: string;
      tone?: string;
      contentType?: 'description' | 'ad_copy' | 'seo_geo' | 'full_kit';
    };

    const catalog = await loadProductsFromDb(c.env.DB);
    const catalogProduct = body.productSlug ? getProduct(body.productSlug, catalog) : undefined;

    const productName = (body.customProductName || catalogProduct?.name || '').trim().slice(0, 120);
    const productSummary = (
      body.customSummary ||
      catalogProduct?.summary ||
      'Minimalist, high-utility desk & planning system designed for calm daily execution.'
    )
      .trim()
      .slice(0, 500);

    if (!productName) {
      return c.json({ error: 'Select a catalog product or enter a product name.' }, 400);
    }

    const contentType =
      body.contentType && ['description', 'ad_copy', 'seo_geo', 'full_kit'].includes(body.contentType)
        ? body.contentType
        : 'full_kit';
    const targetAudience = (
      body.targetAudience ||
      catalogProduct?.goodFor.join(', ') ||
      'Global remote workers, founders, and households'
    )
      .trim()
      .slice(0, 160);
    const targetMarket = (body.targetMarket || 'Global (US, UK, EU, IL, AU)').trim().slice(0, 100);
    const tone = (body.tone || 'Calm editorial & high-converting').trim().slice(0, 80);

    const { kit, provider, attemptedProviders } = await generateMarketingKit(
      {
        productName,
        productSummary,
        targetAudience,
        targetMarket,
        tone,
        contentType,
        priceDisplay: catalogProduct ? formatMoney(catalogProduct.priceUsdCents, 'USD') : '$19',
      },
      c.env
    );

    const id = `gen_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    await c.env.DB.prepare(
      `INSERT INTO generated_content (
        id, product_slug, product_name, content_type, tone, target_market, provider, headline, content_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        id,
        catalogProduct?.slug || null,
        productName,
        contentType,
        tone,
        targetMarket,
        provider,
        kit.headline,
        JSON.stringify(kit)
      )
      .run();

    const cf = (c.req.raw as unknown as { cf?: { country?: string } }).cf;
    const evtId = `evt_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    c.executionCtx.waitUntil(
      c.env.DB.prepare(
        `INSERT INTO analytics_events (id, event_type, label, path, country)
         VALUES (?, 'ai_generate', ?, '/api/ai/generate', ?)`
      )
        .bind(evtId, `${productName}:${provider}`, cf?.country || 'XX')
        .run()
        .catch(() => {})
    );

    return c.json({
      id,
      productName,
      productSlug: catalogProduct?.slug || null,
      contentType,
      provider,
      attemptedProviders,
      kit,
    });
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Unable to generate AI content.' },
      400
    );
  }
});

aiRoutes.get('/ai/recent', async (c) => {
  try {
    const rows = await c.env.DB.prepare(
      `SELECT id, product_slug, product_name, content_type, target_market, provider, headline, created_at
       FROM generated_content
       ORDER BY created_at DESC
       LIMIT 10`
    ).all();
    return c.json({ items: rows.results || [] });
  } catch {
    return c.json({ items: [] });
  }
});
