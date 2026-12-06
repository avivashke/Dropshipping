import { Hono } from 'hono';
import type { Env } from '../types';
import { buildAndSendDailyDigest, sendTrackingUpdateEmail } from '../services/email';
import {
  buildPinterestAuthorizeUrl,
  getPinterestProfile,
  getStoredPinterestToken,
  publishNextQueuedPin,
  savePinterestTokens,
  seedPinterestQueue,
} from '../services/pinterest';

export const adminRoutes = new Hono<{ Bindings: Env }>();

function timingSafeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

adminRoutes.use('*', async (c, next) => {
  const secret = c.env.ADMIN_SECRET;
  if (!secret) {
    return c.json({ error: 'ADMIN_SECRET is not configured on this Worker.' }, 503);
  }
  const provided = c.req.header('x-admin-secret') || '';
  if (!provided || !timingSafeEquals(provided, secret)) {
    return c.json({ error: 'Unauthorized — invalid Admin Secret.' }, 401);
  }
  await next();
});

adminRoutes.get('/overview', async (c) => {
  const [orders, events24h, events7d, topCountries, contacts, customers, generated] =
    await Promise.all([
      c.env.DB.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 80').all(),
      c.env.DB.prepare(
        `SELECT event_type, COUNT(*) as cnt FROM analytics_events
         WHERE created_at >= datetime('now', '-24 hours')
         GROUP BY event_type`
      ).all<{ event_type: string; cnt: number }>(),
      c.env.DB.prepare(
        `SELECT event_type, COUNT(*) as cnt FROM analytics_events
         WHERE created_at >= datetime('now', '-7 days')
         GROUP BY event_type`
      ).all<{ event_type: string; cnt: number }>(),
      c.env.DB.prepare(
        `SELECT country, COUNT(*) as cnt FROM analytics_events
         WHERE created_at >= datetime('now', '-24 hours') AND event_type = 'pageview'
         GROUP BY country ORDER BY cnt DESC LIMIT 8`
      ).all<{ country: string; cnt: number }>(),
      c.env.DB.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 40').all(),
      c.env.DB.prepare('SELECT * FROM customers ORDER BY updated_at DESC LIMIT 30').all(),
      c.env.DB.prepare(
        `SELECT id, product_slug, product_name, content_type, target_market, provider, headline, created_at
         FROM generated_content ORDER BY created_at DESC LIMIT 20`
      ).all(),
    ]);

  const toMap = (rows: Array<{ event_type: string; cnt: number }>) => {
    const out: Record<string, number> = {};
    for (const r of rows) out[r.event_type] = Number(r.cnt || 0);
    return out;
  };

  return c.json({
    orders: orders.results || [],
    analytics24h: toMap(events24h.results || []),
    analytics7d: toMap(events7d.results || []),
    topCountries24h: topCountries.results || [],
    contacts: contacts.results || [],
    customers: customers.results || [],
    generatedContent: generated.results || [],
    config: {
      hasPayPal: Boolean(c.env.PAYPAL_CLIENT_ID && c.env.PAYPAL_CLIENT_SECRET),
      paypalEnv: c.env.PAYPAL_ENV || 'live',
      hasGemini: Boolean(c.env.GEMINI_API_KEY),
      hasOpenRouter: Boolean(c.env.OPENROUTER_API_KEY),
      hasHuggingFace: Boolean(c.env.HF_TOKEN),
      hasResend: Boolean(c.env.RESEND_API_KEY),
      ownerEmail: c.env.OWNER_EMAIL || 'avivashke95@gmail.com',
    },
  });
});

adminRoutes.get('/orders', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 100').all();
  return c.json({ orders: rows.results || [] });
});

adminRoutes.patch('/orders/:id', async (c) => {
  const id = c.req.param('id');
  const body = (await c.req.json()) as {
    status?: string;
    tracking_number?: string;
    tracking_carrier?: string;
    tracking_url?: string;
    notes?: string;
    notifyCustomer?: boolean;
  };

  const allowedStatuses = new Set([
    'pending',
    'paid',
    'processing',
    'shipped',
    'delivered',
    'refunded',
    'canceled',
  ]);
  const nextStatus = body.status && allowedStatuses.has(body.status) ? body.status : null;

  await c.env.DB.prepare(
    `UPDATE orders
     SET status = COALESCE(?, status),
         tracking_number = COALESCE(?, tracking_number),
         tracking_carrier = COALESCE(?, tracking_carrier),
         tracking_url = COALESCE(?, tracking_url),
         notes = COALESCE(?, notes),
         updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      nextStatus,
      body.tracking_number !== undefined ? body.tracking_number.trim() || null : null,
      body.tracking_carrier !== undefined ? body.tracking_carrier.trim() || null : null,
      body.tracking_url !== undefined ? body.tracking_url.trim() || null : null,
      body.notes !== undefined ? body.notes.trim() || null : null,
      id
    )
    .run();

  const updated = await c.env.DB.prepare('SELECT * FROM orders WHERE id = ?')
    .bind(id)
    .first<Record<string, unknown>>();

  if (!updated) {
    return c.json({ error: 'Order not found' }, 404);
  }

  let emailResult: { sent: boolean; provider: string; error?: string } | null = null;
  if (body.notifyCustomer) {
    const origin = new URL(c.req.url).origin || c.env.APP_URL;
    emailResult = await sendTrackingUpdateEmail(c.env, {
      orderId: String(updated.id),
      customerEmail: String(updated.customer_email),
      customerName: updated.customer_name ? String(updated.customer_name) : null,
      status: String(updated.status),
      trackingNumber: updated.tracking_number ? String(updated.tracking_number) : null,
      trackingCarrier: updated.tracking_carrier ? String(updated.tracking_carrier) : null,
      trackingUrl: updated.tracking_url ? String(updated.tracking_url) : null,
      appUrl: origin,
    });
  }

  return c.json({ order: updated, emailResult });
});

adminRoutes.patch('/contacts/:id', async (c) => {
  const id = c.req.param('id');
  const body = (await c.req.json()) as { status?: string };
  const allowed = new Set(['new', 'replied', 'archived']);
  if (!body.status || !allowed.has(body.status)) {
    return c.json({ error: 'Invalid status' }, 400);
  }
  await c.env.DB.prepare('UPDATE contact_messages SET status = ? WHERE id = ?')
    .bind(body.status, id)
    .run();
  const updated = await c.env.DB.prepare('SELECT * FROM contact_messages WHERE id = ?')
    .bind(id)
    .first();
  return c.json({ contact: updated });
});

adminRoutes.post('/digest/send', async (c) => {
  const result = await buildAndSendDailyDigest(c.env);
  return c.json(result);
});

adminRoutes.get('/pinterest/status', async (c) => {
  const tokenRow = await getStoredPinterestToken(c.env);
  const [countsRes, recentRes] = await Promise.all([
    c.env.DB.prepare('SELECT status, COUNT(*) as cnt FROM pinterest_queue GROUP BY status').all<{
      status: string;
      cnt: number;
    }>(),
    c.env.DB.prepare(
      'SELECT id, product_slug, board_name, title, status, pinterest_pin_id, error_message, posted_at, created_at FROM pinterest_queue ORDER BY COALESCE(posted_at, created_at) DESC LIMIT 20'
    ).all(),
  ]);

  const counts: Record<string, number> = { queued: 0, posted: 0, failed: 0 };
  for (const r of countsRes.results || []) counts[r.status] = Number(r.cnt || 0);

  let username = tokenRow?.username || null;
  if (tokenRow && !username) {
    const profile = await getPinterestProfile(c.env);
    username = profile?.username || null;
  }

  return c.json({
    connected: Boolean(tokenRow?.access_token),
    username,
    hasOAuthApp: Boolean(c.env.PINTEREST_CLIENT_ID && c.env.PINTEREST_CLIENT_SECRET),
    callbackUrl: `${new URL(c.req.url).origin}/api/pinterest/callback`,
    schedule: '3 pins/day (11:00, 16:00, 21:00 UTC)',
    counts,
    recent: recentRes.results || [],
  });
});

adminRoutes.get('/pinterest/connect-url', async (c) => {
  try {
    const origin = new URL(c.req.url).origin || c.env.APP_URL;
    const url = await buildPinterestAuthorizeUrl(c.env, origin);
    return c.json({ url });
  } catch (err) {
    return c.json({ error: err instanceof Error ? err.message : 'Unable to build OAuth URL.' }, 400);
  }
});

adminRoutes.post('/pinterest/token', async (c) => {
  try {
    const body = (await c.req.json()) as { accessToken?: string; refreshToken?: string };
    const accessToken = (body.accessToken || '').trim();
    const refreshToken = (body.refreshToken || '').trim() || null;
    if (!accessToken || accessToken.length < 15) {
      return c.json({ error: 'Please paste a valid Pinterest API v5 access token.' }, 400);
    }

    await savePinterestTokens(c.env, { accessToken, refreshToken });
    const profile = await getPinterestProfile(c.env);
    if (!profile) {
      return c.json(
        {
          ok: true,
          warning:
            'Token saved, but /v5/user_account check failed. Verify token scopes include user_accounts:read, boards:write, pins:write.',
        },
        200
      );
    }

    const origin = new URL(c.req.url).origin || c.env.APP_URL;
    await seedPinterestQueue(c.env, origin);
    return c.json({ ok: true, username: profile.username, accountType: profile.account_type || 'BUSINESS' });
  } catch (err) {
    return c.json({ error: err instanceof Error ? err.message : 'Failed to save Pinterest token.' }, 400);
  }
});

adminRoutes.post('/pinterest/seed', async (c) => {
  const origin = new URL(c.req.url).origin || c.env.APP_URL;
  const result = await seedPinterestQueue(c.env, origin);
  return c.json({ ok: true, ...result });
});

adminRoutes.post('/pinterest/post-now', async (c) => {
  const origin = new URL(c.req.url).origin || c.env.APP_URL;
  const result = await publishNextQueuedPin(c.env, origin);
  return c.json(result, result.posted ? 200 : 400);
});

adminRoutes.post('/pinterest/retry-failed', async (c) => {
  const res = await c.env.DB.prepare(
    `UPDATE pinterest_queue SET status = 'queued', error_message = NULL WHERE status = 'failed'`
  ).run();
  return c.json({ ok: true, requeued: res.meta?.changes || 0 });
});
