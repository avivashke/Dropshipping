import type { Env } from '../types';
import pinsData from '../../public/pins/pins.json';
import { generateMarketingKit } from './ai';
import { DEFAULT_PRODUCTS, getProduct } from './catalog';

const PINTEREST_API = 'https://api.pinterest.com/v5';

const PRODUCT_BOARDS: Record<string, string> = {
  'weekly-reset-planner': 'Printable Weekly Planners & Sunday Reset',
  'daily-focus-planner': 'Daily Focus & Deep Work Planners',
  'habit-tracker-pack': 'Minimalist Habit Trackers & Routines',
  'home-systems-binder': 'Home Organization & Cleaning Binders',
  'simple-budget-planner': 'Simple Printable Budget & Finance Planners',
  'complete-collection': 'Quietfold Minimalist Planner Bundles',
  'reset-checklist': 'Free Printable Checklists & Reset Guides',
  'gentle-weekly-reset': 'Gentle Home Reset & Cleaning Routines',
  'reset-wall-01': 'The Reset Wall — Calm Wall Art',
  'reset-wall-02': 'The Reset Wall — Calm Wall Art',
  'reset-wall-03': 'The Reset Wall — Calm Wall Art',
  'reset-wall-04': 'The Reset Wall — Calm Wall Art',
  'reset-wall-05': 'The Reset Wall — Calm Wall Art',
  'reset-wall-06': 'The Reset Wall — Calm Wall Art',
  'reset-wall-set': 'Gallery Wall Sets — The Reset Wall',
  'reset-wall-framed': 'Framed Prints — The Reset Wall',
};

interface SeedPinItem {
  file: string;
  product: string;
  title: string;
  description: string;
  board: string;
  link: string;
  alt?: string;
  /** Optional explicit queue key — required when several pins share one image file. */
  key?: string;
}

export interface PinterestTokenRow {
  access_token: string;
  refresh_token: string | null;
  username: string | null;
  expires_at: string | null;
  updated_at: string;
}

export interface PinterestQueueRow {
  id: string;
  pin_key: string;
  product_slug: string;
  board_name: string;
  board_id: string | null;
  title: string;
  description: string;
  image_path: string;
  link_url: string;
  alt_text: string | null;
  status: string;
  pinterest_pin_id: string | null;
  error_message: string | null;
  posted_at: string | null;
  created_at: string;
}

export async function getStoredPinterestToken(env: Env): Promise<PinterestTokenRow | null> {
  try {
    const row = await env.DB.prepare(
      'SELECT access_token, refresh_token, username, expires_at, updated_at FROM pinterest_tokens WHERE id = ?'
    )
      .bind('primary')
      .first<PinterestTokenRow>();
    if (row?.access_token) return row;
  } catch {
    // table may not exist yet in edge cases
  }

  if (env.PINTEREST_ACCESS_TOKEN) {
    return {
      access_token: env.PINTEREST_ACCESS_TOKEN,
      refresh_token: env.PINTEREST_REFRESH_TOKEN || null,
      username: null,
      expires_at: null,
      updated_at: new Date().toISOString(),
    };
  }
  return null;
}

export async function savePinterestTokens(
  env: Env,
  params: {
    accessToken: string;
    refreshToken?: string | null;
    scope?: string | null;
    expiresIn?: number | null;
    username?: string | null;
  }
): Promise<void> {
  const expiresAt = params.expiresIn
    ? new Date(Date.now() + params.expiresIn * 1000).toISOString()
    : null;

  await env.DB.prepare(
    `INSERT INTO pinterest_tokens (id, access_token, refresh_token, scope, username, expires_at, updated_at)
     VALUES ('primary', ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET
       access_token = excluded.access_token,
       refresh_token = COALESCE(excluded.refresh_token, pinterest_tokens.refresh_token),
       scope = COALESCE(excluded.scope, pinterest_tokens.scope),
       username = COALESCE(excluded.username, pinterest_tokens.username),
       expires_at = COALESCE(excluded.expires_at, pinterest_tokens.expires_at),
       updated_at = datetime('now')`
  )
    .bind(
      params.accessToken,
      params.refreshToken || null,
      params.scope || null,
      params.username || null,
      expiresAt
    )
    .run();
}

async function signState(payload: string, env: Env): Promise<string> {
  const secret = env.ADMIN_SECRET || env.DOWNLOAD_SECRET || 'quietfold-pinterest-state-key';
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${payload}.${hex.slice(0, 32)}`;
}

export async function verifyOAuthState(state: string, env: Env): Promise<boolean> {
  const dot = state.lastIndexOf('.');
  if (dot <= 0) return false;
  const payload = state.slice(0, dot);
  const ts = Number(payload);
  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > 15 * 60_000) return false;
  const expected = await signState(payload, env);
  return state === expected;
}

export async function buildPinterestAuthorizeUrl(env: Env, origin: string): Promise<string> {
  if (!env.PINTEREST_CLIENT_ID) {
    throw new Error('PINTEREST_CLIENT_ID secret is not configured yet.');
  }
  const state = await signState(String(Date.now()), env);
  const redirectUri = `${origin.replace(/\/+$/, '')}/api/pinterest/callback`;
  const params = new URLSearchParams({
    client_id: env.PINTEREST_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'boards:read,boards:write,pins:read,pins:write,user_accounts:read',
    state,
  });
  return `https://www.pinterest.com/oauth/?${params.toString()}`;
}

export async function exchangePinterestCode(
  env: Env,
  code: string,
  origin: string
): Promise<{ username: string | null }> {
  if (!env.PINTEREST_CLIENT_ID || !env.PINTEREST_CLIENT_SECRET) {
    throw new Error('PINTEREST_CLIENT_ID and PINTEREST_CLIENT_SECRET are required for OAuth.');
  }

  const redirectUri = `${origin.replace(/\/+$/, '')}/api/pinterest/callback`;
  const basic = btoa(`${env.PINTEREST_CLIENT_ID}:${env.PINTEREST_CLIENT_SECRET}`);

  const res = await fetch(`${PINTEREST_API}/oauth/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
    }).toString(),
  });

  const data = (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
    scope?: string;
    expires_in?: number;
    message?: string;
  };

  if (!res.ok || !data.access_token) {
    throw new Error(data.message || `Pinterest OAuth exchange failed (${res.status})`);
  }

  let username: string | null = null;
  try {
    const meRes = await fetch(`${PINTEREST_API}/user_account`, {
      headers: { Authorization: `Bearer ${data.access_token}`, Accept: 'application/json' },
    });
    if (meRes.ok) {
      const me = (await meRes.json()) as { username?: string };
      username = me.username || null;
    }
  } catch {
    // ignore username fetch error
  }

  await savePinterestTokens(env, {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || null,
    scope: data.scope || null,
    expiresIn: data.expires_in || null,
    username,
  });

  return { username };
}

async function refreshPinterestToken(env: Env, currentRefreshToken: string): Promise<string> {
  if (!env.PINTEREST_CLIENT_ID || !env.PINTEREST_CLIENT_SECRET) {
    throw new Error('Cannot refresh expired Pinterest token without PINTEREST_CLIENT_ID & PINTEREST_CLIENT_SECRET.');
  }
  const basic = btoa(`${env.PINTEREST_CLIENT_ID}:${env.PINTEREST_CLIENT_SECRET}`);
  const res = await fetch(`${PINTEREST_API}/oauth/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: currentRefreshToken,
    }).toString(),
  });

  const data = (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    message?: string;
  };

  if (!res.ok || !data.access_token) {
    throw new Error(data.message || `Pinterest token refresh failed (${res.status})`);
  }

  await savePinterestTokens(env, {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || currentRefreshToken,
    expiresIn: data.expires_in || null,
  });

  return data.access_token;
}

async function pinterestApi<T>(
  env: Env,
  path: string,
  init?: RequestInit,
  allowRetry = true
): Promise<T> {
  const tokenRow = await getStoredPinterestToken(env);
  if (!tokenRow?.access_token) {
    throw new Error('Pinterest account is not connected yet.');
  }

  const res = await fetch(`${PINTEREST_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${tokenRow.access_token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401 && allowRetry && tokenRow.refresh_token) {
    await refreshPinterestToken(env, tokenRow.refresh_token);
    return pinterestApi<T>(env, path, init, false);
  }

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Pinterest API ${path} (${res.status}): ${text.slice(0, 260)}`);
  }
  return (text ? JSON.parse(text) : {}) as T;
}

export async function getPinterestProfile(env: Env): Promise<{ username: string; account_type?: string } | null> {
  try {
    const profile = await pinterestApi<{ username: string; account_type?: string }>(env, '/user_account');
    if (profile?.username) {
      await env.DB.prepare("UPDATE pinterest_tokens SET username = ?, updated_at = datetime('now') WHERE id = 'primary'")
        .bind(profile.username)
        .run()
        .catch(() => {});
    }
    return profile;
  } catch {
    return null;
  }
}

export async function ensurePinterestBoard(env: Env, boardName: string): Promise<string> {
  const target = boardName.trim().slice(0, 50);
  const existing = await pinterestApi<{ items?: Array<{ id: string; name: string }> }>(
    env,
    '/boards?page_size=100'
  );
  const found = (existing.items || []).find(
    (b) => b.name.trim().toLowerCase() === target.toLowerCase()
  );
  if (found?.id) return found.id;

  const created = await pinterestApi<{ id: string }>(env, '/boards', {
    method: 'POST',
    body: JSON.stringify({
      name: target,
      description: `Quietfold Studio — ${target}. Undated A4 & US Letter printable planners and bound editions.`,
      privacy: 'PUBLIC',
    }),
  });
  return created.id;
}

export async function seedPinterestQueue(env: Env, origin?: string): Promise<{ inserted: number; total: number }> {
  const baseUrl = (origin || env.APP_URL || 'https://quietfold.org').replace(/\/+$/, '');
  const list = (pinsData as SeedPinItem[]) || [];

  const statements: D1PreparedStatement[] = [];
  for (const pin of list) {
    const pinKey = pin.key || pin.file.replace(/^\/pins\//, '').replace(/\.png$/i, '');
    const boardName = PRODUCT_BOARDS[pin.product] || pin.board || 'Quietfold Printable Planners';
    // Prefer the per-pin link (origin rewritten to the canonical base URL); fall back to the shop anchor.
    let linkUrl = `${baseUrl}/?utm_source=pinterest&utm_medium=organic&utm_campaign=${encodeURIComponent(pin.product)}#shop`;
    if (pin.link) {
      try {
        const u = new URL(pin.link);
        linkUrl = `${baseUrl}${u.pathname}${u.search}${u.hash}`;
      } catch {
        // keep the fallback link
      }
    }
    const id = `pin_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;

    statements.push(
      env.DB.prepare(
        `INSERT OR IGNORE INTO pinterest_queue (
          id, pin_key, product_slug, board_name, title, description, image_path, link_url, alt_text, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued')`
      ).bind(
        id,
        pinKey,
        pin.product,
        boardName,
        pin.title.slice(0, 100),
        pin.description.slice(0, 800),
        pin.file,
        linkUrl,
        (pin.alt || pin.title).slice(0, 500)
      )
    );
  }

  if (statements.length > 0) {
    await env.DB.batch(statements);
  }

  const countRow = await env.DB.prepare('SELECT COUNT(*) as cnt FROM pinterest_queue').first<{ cnt: number }>();
  return { inserted: list.length, total: Number(countRow?.cnt || 0) };
}

async function generateFreshAiPinIntoQueue(env: Env, baseUrl: string): Promise<PinterestQueueRow | null> {
  const list = (pinsData as SeedPinItem[]) || [];
  if (list.length === 0) return null;

  const randomPin = list[Math.floor(Math.random() * list.length)];
  const product = getProduct(randomPin.product, DEFAULT_PRODUCTS);
  const { kit } = await generateMarketingKit(
    {
      productName: product?.name || randomPin.title,
      productSummary: product?.summary || randomPin.description,
      targetAudience: product?.goodFor.join(', ') || 'Busy planners & remote workers',
      targetMarket: 'Global (US, UK, EU, AU)',
      tone: 'Searchable Pinterest editorial',
      contentType: 'ad_copy',
    },
    env
  );

  const stamp = Date.now().toString(36);
  const id = `pin_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
  const pinKey = `${randomPin.product}-ai-${stamp}`;
  const boardName = PRODUCT_BOARDS[randomPin.product] || 'Quietfold Printable Planners';
  const linkUrl = `${baseUrl}/?utm_source=pinterest&utm_medium=organic&utm_campaign=${encodeURIComponent(randomPin.product)}#shop`;

  await env.DB.prepare(
    `INSERT INTO pinterest_queue (
      id, pin_key, product_slug, board_name, title, description, image_path, link_url, alt_text, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued')`
  )
    .bind(
      id,
      pinKey,
      randomPin.product,
      boardName,
      kit.headline.slice(0, 100),
      kit.ads.pinterestPin.slice(0, 800),
      randomPin.file,
      linkUrl,
      (randomPin.alt || kit.headline).slice(0, 500)
    )
    .run();

  return env.DB.prepare('SELECT * FROM pinterest_queue WHERE id = ?').bind(id).first<PinterestQueueRow>();
}

export async function publishNextQueuedPin(
  env: Env,
  origin?: string
): Promise<{
  posted: boolean;
  skippedReason?: string;
  pinId?: string;
  pinUrl?: string;
  title?: string;
  boardName?: string;
  error?: string;
}> {
  const tokenRow = await getStoredPinterestToken(env);
  if (!tokenRow?.access_token) {
    return {
      posted: false,
      skippedReason: 'Pinterest account is not connected yet (connect via /admin or set PINTEREST_ACCESS_TOKEN).',
    };
  }

  const baseUrl = (origin || env.APP_URL || 'https://quietfold.org').replace(/\/+$/, '');

  // Auto-seed the pre-made Quietfold pins on first run
  const totalRow = await env.DB.prepare('SELECT COUNT(*) as cnt FROM pinterest_queue').first<{ cnt: number }>();
  if (Number(totalRow?.cnt || 0) === 0) {
    await seedPinterestQueue(env, baseUrl);
  }

  let nextPin = await env.DB.prepare(
    `SELECT * FROM pinterest_queue WHERE status = 'queued' ORDER BY created_at ASC LIMIT 1`
  ).first<PinterestQueueRow>();

  // Once all 28 base pins are posted, generate a fresh AI-written pin variation so marketing keeps rolling!
  if (!nextPin) {
    nextPin = await generateFreshAiPinIntoQueue(env, baseUrl);
  }

  if (!nextPin) {
    return { posted: false, skippedReason: 'No queued pins available.' };
  }

  try {
    const boardId = nextPin.board_id || (await ensurePinterestBoard(env, nextPin.board_name));
    const imageUrl = `${baseUrl}${nextPin.image_path.startsWith('/') ? '' : '/'}${nextPin.image_path}`;

    const created = await pinterestApi<{ id: string }>(env, '/pins', {
      method: 'POST',
      body: JSON.stringify({
        board_id: boardId,
        title: nextPin.title.slice(0, 100),
        description: nextPin.description.slice(0, 800),
        link: nextPin.link_url,
        alt_text: (nextPin.alt_text || nextPin.title).slice(0, 500),
        media_source: {
          source_type: 'image_url',
          url: imageUrl,
        },
      }),
    });

    await env.DB.prepare(
      `UPDATE pinterest_queue
       SET status = 'posted', board_id = ?, pinterest_pin_id = ?, error_message = NULL, posted_at = datetime('now')
       WHERE id = ?`
    )
      .bind(boardId, created.id, nextPin.id)
      .run();

    const evtId = `evt_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    await env.DB.prepare(
      `INSERT INTO analytics_events (id, event_type, label, path, country)
       VALUES (?, 'click', ?, '/cron/pinterest', 'XX')`
    )
      .bind(evtId, `pinterest_posted:${nextPin.product_slug}:${created.id}`)
      .run()
      .catch(() => {});

    return {
      posted: true,
      pinId: created.id,
      pinUrl: `https://www.pinterest.com/pin/${created.id}/`,
      title: nextPin.title,
      boardName: nextPin.board_name,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Pinterest API publish failed';
    await env.DB.prepare(
      `UPDATE pinterest_queue SET status = 'failed', error_message = ? WHERE id = ?`
    )
      .bind(msg.slice(0, 500), nextPin.id)
      .run();

    return {
      posted: false,
      title: nextPin.title,
      boardName: nextPin.board_name,
      error: msg,
    };
  }
}
