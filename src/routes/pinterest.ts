import { Hono } from 'hono';
import type { Env } from '../types';
import { exchangePinterestCode, seedPinterestQueue, verifyOAuthState } from '../services/pinterest';

export const pinterestRoutes = new Hono<{ Bindings: Env }>();

pinterestRoutes.get('/pinterest/callback', async (c) => {
  const code = (c.req.query('code') || '').trim();
  const state = (c.req.query('state') || '').trim();
  const error = (c.req.query('error') || '').trim();
  const origin = new URL(c.req.url).origin || c.env.APP_URL;

  if (error || !code) {
    return c.redirect(`${origin}/admin?pinterest=error&reason=${encodeURIComponent(error || 'missing_code')}`);
  }

  const validState = await verifyOAuthState(state, c.env);
  if (!validState) {
    return c.redirect(`${origin}/admin?pinterest=error&reason=invalid_state`);
  }

  try {
    const { username } = await exchangePinterestCode(c.env, code, origin);
    await seedPinterestQueue(c.env, origin);
    return c.redirect(
      `${origin}/admin?pinterest=connected${username ? `&user=${encodeURIComponent(username)}` : ''}`
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'oauth_failed';
    return c.redirect(`${origin}/admin?pinterest=error&reason=${encodeURIComponent(msg.slice(0, 140))}`);
  }
});
