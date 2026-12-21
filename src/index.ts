import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Env } from './types';
import { storeRoutes } from './routes/store';
import { checkoutRoutes } from './routes/checkout';
import { aiRoutes } from './routes/ai';
import { analyticsRoutes } from './routes/analytics';
import { adminRoutes } from './routes/admin';
import { pinterestRoutes } from './routes/pinterest';
import { buildAndSendDailyDigest } from './services/email';
import { publishNextQueuedPin } from './services/pinterest';
import { generateMarketingDrafts } from './services/marketing';

const app = new Hono<{ Bindings: Env }>();

app.use('/api/*', cors());

app.get('/api/health', (c) => {
  return c.json({
    ok: true,
    service: c.env.APP_NAME || 'Quietfold',
    paypalConfigured: Boolean(c.env.PAYPAL_CLIENT_ID && c.env.PAYPAL_CLIENT_SECRET),
    paypalEnv: c.env.PAYPAL_ENV || 'live',
    aiPrimary: c.env.GEMINI_API_KEY ? 'gemini-2.5-flash' : 'free-web-pool',
    timestamp: new Date().toISOString(),
  });
});

app.route('/api', storeRoutes);
app.route('/api', checkoutRoutes);
app.route('/api', aiRoutes);
app.route('/api', analyticsRoutes);
app.route('/api', pinterestRoutes);
app.route('/api/admin', adminRoutes);

app.all('*', async (c) => {
  if (c.env.ASSETS) {
    const url = new URL(c.req.url);
    const cleanPath = url.pathname.replace(/\/+$/, '') || '/';
    if (
      cleanPath === '/terms' ||
      cleanPath === '/privacy' ||
      cleanPath === '/refunds' ||
      cleanPath === '/admin'
    ) {
      url.pathname = `${cleanPath}.html`;
      return c.env.ASSETS.fetch(new Request(url.toString(), c.req.raw));
    }
    // SPA fallback: Pinterest pin traffic (and any /product/:slug link) lands on
    // the storefront buying page instead of a 404. Assets use absolute paths.
    if (cleanPath.startsWith('/product/')) {
      url.pathname = '/';
      return c.env.ASSETS.fetch(new Request(url.toString(), c.req.raw));
    }
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text('Not Found', 404);
});

export default {
  fetch: app.fetch,
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    if (controller.cron === '0 7 * * *') {
      ctx.waitUntil(buildAndSendDailyDigest(env));
    } else if (controller.cron === '0 8 * * 1') {
      // DRAFT-ONLY GUARD: weekly cron may only create marketing drafts.
      // It never publishes, sends, or posts. generateMarketingDrafts hardcodes
      // status='draft' and the approval queue requires manual approve/publish.
      if (env.MARKETING_DRAFT_ONLY === 'false') {
        console.warn('Marketing draft cron disabled by MARKETING_DRAFT_ONLY=false');
      } else {
        ctx.waitUntil(
          generateMarketingDrafts(env, { origin: env.APP_URL, draftOnly: true })
            .then(() => undefined)
            .catch(() => undefined)
        );
      }
    } else {
      ctx.waitUntil(publishNextQueuedPin(env));
    }
  },
};
