import { Hono } from 'hono';
import type { Env, SupportedCurrency } from '../types';
import {
  CURRENCY_RATES,
  PROMO_CODES,
  SHIPPING_ZONES,
  convertUsdCents,
  getShippingZone,
  loadProductsFromDb,
} from '../services/catalog';
import { verifyDownloadToken } from '../services/token';
import { getUtmLinkBySlug, incrementUtmClick } from '../services/marketing';
import { buildPdf, fileNameFor, productsForSlugs } from '../services/pdf/build';
import type { SizeKey } from '../services/pdf/sheet';

export const storeRoutes = new Hono<{ Bindings: Env }>();

storeRoutes.get('/catalog', async (c) => {
  const products = (await loadProductsFromDb(c.env.DB)).filter((p) => !p.draft);
  const paypalEnv = c.env.PAYPAL_ENV === 'live' ? 'live' : 'sandbox';
  const cf = (c.req.raw as unknown as { cf?: { country?: string } }).cf;

  return c.json({
    products,
    currencies: CURRENCY_RATES,
    shippingZones: SHIPPING_ZONES,
    promoHints: Object.entries(PROMO_CODES).map(([code, v]) => ({ code, label: v.label })),
    visitorCountry: cf?.country || 'US',
    paypalConfigured: Boolean(c.env.PAYPAL_CLIENT_ID && c.env.PAYPAL_CLIENT_SECRET),
    paypalEnv,
    whatsappNumber: c.env.WHATSAPP_NUMBER || '972586735953',
  });
});

storeRoutes.get('/shipping/estimate', (c) => {
  const country = (c.req.query('country') || 'US').toUpperCase();
  const currencyRaw = (c.req.query('currency') || 'USD').toUpperCase();
  const currency: SupportedCurrency =
    currencyRaw in CURRENCY_RATES ? (currencyRaw as SupportedCurrency) : 'USD';
  const subtotalCents = Math.max(0, Number(c.req.query('subtotalCents') || 0));

  const zone = getShippingZone(country);
  const thresholdCents = convertUsdCents(zone.freeThresholdUsdCents, currency);
  const shippingCents =
    subtotalCents >= thresholdCents ? 0 : convertUsdCents(zone.shippingUsdCents, currency);

  const now = new Date();
  const addBizDays = (days: number) => {
    const d = new Date(now);
    let added = 0;
    while (added < days) {
      d.setDate(d.getDate() + 1);
      const day = d.getDay();
      if (day !== 0 && day !== 6) added++;
    }
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return c.json({
    zone,
    currency,
    shippingCents,
    freeThresholdCents: thresholdCents,
    freeShippingRemainingCents: Math.max(0, thresholdCents - subtotalCents),
    estimatedWindow: {
      earliest: addBizDays(zone.dispatchDays[0] + zone.transitDays[0]),
      latest: addBizDays(zone.dispatchDays[1] + zone.transitDays[1]),
    },
  });
});

storeRoutes.get('/activity', async (c) => {
  try {
    const rows = await c.env.DB.prepare(
      `SELECT id, customer_label, product_name, fulfillment_type, country_code, location_label, created_at
       FROM activity_feed
       ORDER BY created_at DESC
       LIMIT 12`
    ).all();
    return c.json({ activity: rows.results || [] });
  } catch {
    return c.json({ activity: [] });
  }
});

storeRoutes.get('/download', async (c) => {
  const token = c.req.query('t');
  const sizeRaw = (c.req.query('size') || 'a4').toLowerCase();
  const size: SizeKey = sizeRaw === 'letter' ? 'letter' : 'a4';

  const payload = await verifyDownloadToken(token, c.env);
  if (!payload) {
    return c.json(
      { error: 'Download link is invalid or expired. Look up your order in My Orders to get a fresh link.' },
      403
    );
  }

  const catalog = await loadProductsFromDb(c.env.DB);
  const products = productsForSlugs(payload.s, catalog);
  const pdfBytes = await buildPdf(products, size);
  const filename = fileNameFor(products, size);

  const cf = (c.req.raw as unknown as { cf?: { country?: string } }).cf;
  const evtId = `evt_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
  c.executionCtx.waitUntil(
    c.env.DB.prepare(
      `INSERT INTO analytics_events (id, event_type, label, path, country)
       VALUES (?, 'pdf_download', ?, '/api/download', ?)`
    )
      .bind(evtId, `${payload.o}:${size}`, cf?.country || 'XX')
      .run()
      .catch(() => {})
  );

  return new Response(pdfBytes, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
    },
  });
});

storeRoutes.get('/free-checklist', async (c) => {
  const sizeRaw = (c.req.query('size') || 'a4').toLowerCase();
  const size: SizeKey = sizeRaw === 'letter' ? 'letter' : 'a4';
  const catalog = await loadProductsFromDb(c.env.DB);
  const products = productsForSlugs(['reset-checklist'], catalog);
  const pdfBytes = await buildPdf(products, size);

  const cf = (c.req.raw as unknown as { cf?: { country?: string } }).cf;
  const evtId = `evt_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
  c.executionCtx.waitUntil(
    c.env.DB.prepare(
      `INSERT INTO analytics_events (id, event_type, label, path, country)
       VALUES (?, 'pdf_download', ?, '/api/free-checklist', ?)`
    )
      .bind(evtId, `free-checklist:${size}`, cf?.country || 'XX')
      .run()
      .catch(() => {})
  );

  return new Response(pdfBytes, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="quietfold-reset-checklist-${size}.pdf"`,
      'Cache-Control': 'public, max-age=3600',
    },
  });
});

storeRoutes.post('/newsletter', async (c) => {
  try {
    const body = (await c.req.json()) as { email?: string };
    const email = (body.email || '').trim().toLowerCase().slice(0, 160);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return c.json({ error: 'Please enter a valid email address.' }, 400);
    }

    const cf = (c.req.raw as unknown as { cf?: { country?: string } }).cf;
    const id = `sub_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    await c.env.DB.prepare(
      `INSERT OR IGNORE INTO newsletter_subscribers (id, email, country) VALUES (?, ?, ?)`
    )
      .bind(id, email, cf?.country || 'XX')
      .run();

    const origin = new URL(c.req.url).origin;
    return c.json({
      ok: true,
      freeLinks: {
        a4: `${origin}/api/free-checklist?size=a4`,
        letter: `${origin}/api/free-checklist?size=letter`,
      },
    });
  } catch {
    return c.json({ error: 'Unable to subscribe right now.' }, 400);
  }
});

storeRoutes.get('/go/:slug', async (c) => {
  const slug = c.req.param('slug');
  const link = await getUtmLinkBySlug(c.env, slug);
  if (!link) {
    return c.redirect(`${new URL(c.req.url).origin}/`, 302);
  }
  c.executionCtx.waitUntil(incrementUtmClick(c.env, slug));
  return c.redirect(link.destination_url, 302);
});
