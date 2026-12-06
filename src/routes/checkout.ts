import { Hono } from 'hono';
import type { CartItemInput, Env, FulfillmentType, SupportedCurrency } from '../types';
import {
  CURRENCY_RATES,
  formatMoney,
  loadProductsFromDb,
  priceCart,
} from '../services/catalog';
import { createPaddleTransaction, verifyPaddleWebhookSignature } from '../services/paddle';
import {
  DOWNLOAD_TTL_DAYS,
  buildDownloadLinks,
  signDownloadToken,
} from '../services/token';
import { sendOrderConfirmationEmails } from '../services/email';

export const checkoutRoutes = new Hono<{ Bindings: Env }>();

function getCatalogPriceMap(env: Env): Record<string, string | undefined> {
  return {
    'weekly-reset-planner': env.PADDLE_PRICE_WEEKLY,
    'daily-focus-planner': env.PADDLE_PRICE_DAILY,
    'habit-tracker-pack': env.PADDLE_PRICE_HABIT,
    'home-systems-binder': env.PADDLE_PRICE_HOME,
    'simple-budget-planner': env.PADDLE_PRICE_BUDGET,
    'complete-collection': env.PADDLE_PRICE_BUNDLE,
  };
}

async function upsertCustomer(
  db: D1Database,
  params: {
    email: string;
    name: string | null;
    country: string;
    currency: SupportedCurrency;
    paidDeltaCents?: number;
  }
): Promise<string> {
  const existing = await db
    .prepare('SELECT id FROM customers WHERE email = ?')
    .bind(params.email)
    .first<{ id: string }>();

  if (existing?.id) {
    if (params.paidDeltaCents && params.paidDeltaCents > 0) {
      await db
        .prepare(
          `UPDATE customers
           SET name = COALESCE(?, name),
               country = ?,
               currency = ?,
               orders_count = orders_count + 1,
               total_spent_cents = total_spent_cents + ?,
               updated_at = datetime('now')
           WHERE id = ?`
        )
        .bind(params.name, params.country, params.currency, params.paidDeltaCents, existing.id)
        .run();
    }
    return existing.id;
  }

  const customerId = `cus_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
  await db
    .prepare(
      `INSERT INTO customers (id, email, name, country, currency, orders_count, total_spent_cents)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      customerId,
      params.email,
      params.name,
      params.country,
      params.currency,
      params.paidDeltaCents && params.paidDeltaCents > 0 ? 1 : 0,
      params.paidDeltaCents || 0
    )
    .run();

  return customerId;
}

checkoutRoutes.post('/checkout', async (c) => {
  try {
    const body = (await c.req.json()) as {
      items?: CartItemInput[];
      currency?: SupportedCurrency;
      customerEmail?: string;
      customerName?: string;
      fulfillmentType?: FulfillmentType;
      shippingCountry?: string;
      shippingAddress?: string;
      promoCode?: string;
      notes?: string;
    };

    const email = (body.customerEmail || '').trim().toLowerCase().slice(0, 160);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return c.json({ error: 'Please enter a valid email address for receipts and instant PDF delivery.' }, 400);
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0) {
      return c.json({ error: 'Your cart is empty. Add at least one planner to continue.' }, 400);
    }

    const fulfillmentType: FulfillmentType =
      body.fulfillmentType === 'print_and_digital' ? 'print_and_digital' : 'digital';
    const shippingCountry = (body.shippingCountry || 'US').toUpperCase().slice(0, 8);
    const shippingAddress = (body.shippingAddress || '').trim().slice(0, 400);

    if (fulfillmentType === 'print_and_digital' && shippingAddress.length < 8) {
      return c.json(
        { error: 'Please enter your full street address and postal code for Printed & Bound delivery.' },
        400
      );
    }

    const currency: SupportedCurrency =
      body.currency && body.currency in CURRENCY_RATES ? body.currency : 'USD';

    const products = await loadProductsFromDb(c.env.DB);
    const priced = priceCart({
      items: rawItems,
      products,
      currency,
      fulfillmentType,
      shippingCountry,
      promoCode: body.promoCode,
    });

    if (priced.items.length === 0 || priced.amountCents <= 0) {
      return c.json({ error: 'No valid paid items found in your cart.' }, 400);
    }

    const customerName = (body.customerName || '').trim().slice(0, 120) || null;
    const orderId = `QF-${crypto.randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()}`;
    const origin = new URL(c.req.url).origin || c.env.APP_URL;

    const downloadToken = await signDownloadToken(
      {
        s: priced.items.map((i) => i.slug),
        o: orderId,
        e: Math.floor(Date.now() / 1000) + DOWNLOAD_TTL_DAYS * 86_400,
      },
      c.env
    );

    const paddleConfigured = Boolean(c.env.PADDLE_API_KEY);
    const paddleEnv = c.env.PADDLE_ENV === 'production' ? 'production' : 'sandbox';

    const customerId = await upsertCustomer(c.env.DB, {
      email,
      name: customerName,
      country: shippingCountry,
      currency,
      paidDeltaCents: paddleConfigured ? 0 : priced.amountCents,
    });

    const initialStatus = paddleConfigured
      ? 'pending'
      : fulfillmentType === 'print_and_digital'
        ? 'processing'
        : 'paid';

    await c.env.DB.prepare(
      `INSERT INTO orders (
        id, customer_id, customer_email, customer_name, fulfillment_type,
        shipping_country, shipping_address, shipping_cents, subtotal_cents,
        discount_cents, amount_cents, currency, promo_code, items_json,
        status, paddle_mode, download_token, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        orderId,
        customerId,
        email,
        customerName,
        fulfillmentType,
        shippingCountry,
        shippingAddress || null,
        priced.shippingCents,
        priced.subtotalCents,
        priced.discountCents,
        priced.amountCents,
        currency,
        priced.appliedPromo,
        JSON.stringify(priced.items),
        initialStatus,
        paddleConfigured ? 'paddle' : 'demo',
        downloadToken,
        (body.notes || '').trim().slice(0, 500) || null
      )
      .run();

    // Log analytics event
    const cf = (c.req.raw as unknown as { cf?: { country?: string } }).cf;
    const evtId = `evt_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    c.executionCtx.waitUntil(
      c.env.DB.prepare(
        `INSERT INTO analytics_events (id, event_type, label, path, country)
         VALUES (?, 'checkout_submit', ?, '/api/checkout', ?)`
      )
        .bind(evtId, `${fulfillmentType}:${currency}:${priced.amountCents}`, cf?.country || shippingCountry)
        .run()
        .catch(() => {})
    );

    const itemsSummary = priced.items.map((i) => `${i.name}${i.qty > 1 ? ` ×${i.qty}` : ''}`).join(', ');
    const amountDisplay = `${formatMoney(priced.amountCents, currency)} ${currency}`;

    // LIVE PADDLE BILLING MODE
    if (paddleConfigured && c.env.PADDLE_API_KEY) {
      const txn = await createPaddleTransaction({
        apiKey: c.env.PADDLE_API_KEY,
        env: paddleEnv,
        orderId,
        items: priced.items,
        shippingCents: priced.shippingCents,
        discountCents: priced.discountCents,
        amountCents: priced.amountCents,
        currency,
        customerEmail: email,
        fulfillmentType,
        shippingCountry,
        catalogPriceMap: getCatalogPriceMap(c.env),
      });

      await c.env.DB.prepare(
        `UPDATE orders SET paddle_transaction_id = ?, updated_at = datetime('now') WHERE id = ?`
      )
        .bind(txn.transactionId, orderId)
        .run();

      return c.json({
        mode: 'paddle',
        orderId,
        transactionId: txn.transactionId,
        checkoutUrl: txn.checkoutUrl,
        paddleEnv,
        paddleClientToken: c.env.PADDLE_CLIENT_TOKEN || null,
        amountCents: priced.amountCents,
        currency,
      });
    }

    // AUTOMATIC DEMO / SANDBOX MODE (when Paddle keys are not yet configured)
    const actId = `act_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const firstName = customerName ? customerName.split(/\s+/)[0] : email.split('@')[0];
    await c.env.DB.prepare(
      `INSERT INTO activity_feed (id, customer_label, product_name, fulfillment_type, country_code, location_label)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(
        actId,
        `${firstName.slice(0, 14)}.`,
        priced.items[0].name,
        fulfillmentType,
        shippingCountry,
        priced.shippingZone.name
      )
      .run();

    const downloadLinks = buildDownloadLinks(origin, downloadToken);
    c.executionCtx.waitUntil(
      sendOrderConfirmationEmails(c.env, {
        orderId,
        customerEmail: email,
        customerName,
        itemsSummary,
        amountDisplay,
        fulfillmentType,
        shippingCountry,
        mode: 'demo',
        appUrl: origin,
        downloadLinks,
      }).catch(() => {})
    );

    return c.json({
      mode: 'demo',
      orderId,
      status: initialStatus,
      amountCents: priced.amountCents,
      currency,
      downloadLinks,
      message:
        'Demo/Sandbox checkout completed (PADDLE_API_KEY not set). Your real A4 & US Letter PDFs are ready immediately.',
    });
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : 'Unable to start checkout.' },
      400
    );
  }
});

checkoutRoutes.post('/webhooks/paddle', async (c) => {
  const rawBody = await c.req.text();
  const signatureHeader = c.req.header('Paddle-Signature') || c.req.header('paddle-signature') || '';

  if (c.env.PADDLE_WEBHOOK_SECRET) {
    const valid = await verifyPaddleWebhookSignature(
      rawBody,
      signatureHeader,
      c.env.PADDLE_WEBHOOK_SECRET
    );
    if (!valid) {
      return c.json({ error: 'Invalid Paddle webhook signature.' }, 401);
    }
  } else if (c.env.PADDLE_ENV === 'production') {
    return c.json({ error: 'PADDLE_WEBHOOK_SECRET is required in production.' }, 503);
  }

  let event: {
    event_type?: string;
    data?: {
      id?: string;
      status?: string;
      transaction_id?: string;
      custom_data?: { order_id?: string };
    };
  };

  try {
    event = JSON.parse(rawBody);
  } catch {
    return c.json({ error: 'Invalid JSON payload.' }, 400);
  }

  const eventType = event.event_type || '';
  const data = event.data || {};
  const origin = new URL(c.req.url).origin || c.env.APP_URL;

  if (eventType === 'transaction.completed' || eventType === 'transaction.paid') {
    const orderId = data.custom_data?.order_id;
    const txnId = data.id || null;

    const orderRow = orderId
      ? await c.env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first<Record<string, unknown>>()
      : txnId
        ? await c.env.DB.prepare('SELECT * FROM orders WHERE paddle_transaction_id = ?')
            .bind(txnId)
            .first<Record<string, unknown>>()
        : null;

    if (orderRow && String(orderRow.status) === 'pending') {
      const id = String(orderRow.id);
      const fulfillmentType = String(orderRow.fulfillment_type || 'digital');
      const nextStatus = fulfillmentType === 'print_and_digital' ? 'processing' : 'paid';
      const currency = String(orderRow.currency || 'USD') as SupportedCurrency;
      const amountCents = Number(orderRow.amount_cents || 0);
      const email = String(orderRow.customer_email || '');
      const customerName = orderRow.customer_name ? String(orderRow.customer_name) : null;
      const shippingCountry = String(orderRow.shipping_country || 'US');
      const items = safeParseItems(orderRow.items_json);
      const downloadToken = String(orderRow.download_token || '');

      await c.env.DB.prepare(
        `UPDATE orders
         SET status = ?,
             paddle_transaction_id = COALESCE(?, paddle_transaction_id),
             updated_at = datetime('now')
         WHERE id = ?`
      )
        .bind(nextStatus, txnId, id)
        .run();

      await upsertCustomer(c.env.DB, {
        email,
        name: customerName,
        country: shippingCountry,
        currency,
        paidDeltaCents: amountCents,
      });

      const actId = `act_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
      const customerLabel = customerName ? `${customerName.split(/\s+/)[0]}.` : 'Verified Buyer';
      await c.env.DB.prepare(
        `INSERT INTO activity_feed (id, customer_label, product_name, fulfillment_type, country_code, location_label)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
        .bind(
          actId,
          customerLabel,
          items[0]?.name || 'Quietfold Planner',
          fulfillmentType,
          shippingCountry,
          shippingCountry
        )
        .run();

      const itemsSummary = items.map((i) => `${i.name}${i.qty > 1 ? ` ×${i.qty}` : ''}`).join(', ');
      const amountDisplay = `${formatMoney(amountCents, currency)} ${currency}`;
      const downloadLinks = downloadToken ? buildDownloadLinks(origin, downloadToken) : null;

      await sendOrderConfirmationEmails(c.env, {
        orderId: id,
        customerEmail: email,
        customerName,
        itemsSummary,
        amountDisplay,
        fulfillmentType,
        shippingCountry,
        mode: 'paddle',
        appUrl: origin,
        downloadLinks,
      });
    }
  } else if (eventType === 'transaction.payment_failed' || eventType === 'transaction.canceled') {
    const orderId = data.custom_data?.order_id;
    if (orderId) {
      await c.env.DB.prepare(
        `UPDATE orders SET status = 'canceled', updated_at = datetime('now') WHERE id = ? AND status = 'pending'`
      )
        .bind(orderId)
        .run();
    }
  } else if (eventType === 'adjustment.created') {
    const txnId = data.transaction_id;
    if (txnId) {
      await c.env.DB.prepare(
        `UPDATE orders SET status = 'refunded', updated_at = datetime('now') WHERE paddle_transaction_id = ?`
      )
        .bind(txnId)
        .run();
    }
  }

  return c.json({ received: true });
});

checkoutRoutes.get('/orders/:id', async (c) => {
  const id = c.req.param('id').trim();
  const order = await c.env.DB.prepare('SELECT * FROM orders WHERE UPPER(id) = UPPER(?)')
    .bind(id)
    .first<Record<string, unknown>>();

  if (!order) {
    return c.json({ error: 'Order not found. Double-check your Order ID (e.g. QF-...) or search by email.' }, 404);
  }

  const origin = new URL(c.req.url).origin || c.env.APP_URL;
  const isPaid = ['paid', 'processing', 'shipped', 'delivered'].includes(String(order.status));
  const downloadToken = order.download_token ? String(order.download_token) : '';

  return c.json({
    order: {
      id: order.id,
      customer_email: order.customer_email,
      customer_name: order.customer_name,
      fulfillment_type: order.fulfillment_type,
      shipping_country: order.shipping_country,
      shipping_cents: order.shipping_cents,
      subtotal_cents: order.subtotal_cents,
      discount_cents: order.discount_cents,
      amount_cents: order.amount_cents,
      currency: order.currency,
      promo_code: order.promo_code,
      items: safeParseItems(order.items_json),
      status: order.status,
      tracking_number: order.tracking_number,
      tracking_carrier: order.tracking_carrier,
      tracking_url: order.tracking_url,
      paddle_mode: order.paddle_mode,
      created_at: order.created_at,
      updated_at: order.updated_at,
      downloadLinks: isPaid && downloadToken ? buildDownloadLinks(origin, downloadToken) : null,
    },
  });
});

checkoutRoutes.get('/orders', async (c) => {
  const email = (c.req.query('email') || '').trim().toLowerCase();
  if (!email) {
    return c.json({ error: 'Provide an email query parameter to look up your orders.' }, 400);
  }

  const rows = await c.env.DB.prepare(
    `SELECT id, customer_email, customer_name, fulfillment_type, shipping_country,
            amount_cents, currency, items_json, status, tracking_number,
            tracking_carrier, tracking_url, paddle_mode, download_token, created_at
     FROM orders
     WHERE LOWER(customer_email) = ?
     ORDER BY created_at DESC
     LIMIT 25`
  )
    .bind(email)
    .all<Record<string, unknown>>();

  const origin = new URL(c.req.url).origin || c.env.APP_URL;
  const orders = (rows.results || []).map((o) => {
    const isPaid = ['paid', 'processing', 'shipped', 'delivered'].includes(String(o.status));
    const token = o.download_token ? String(o.download_token) : '';
    return {
      id: o.id,
      customer_email: o.customer_email,
      customer_name: o.customer_name,
      fulfillment_type: o.fulfillment_type,
      shipping_country: o.shipping_country,
      amount_cents: o.amount_cents,
      currency: o.currency,
      items: safeParseItems(o.items_json),
      status: o.status,
      tracking_number: o.tracking_number,
      tracking_carrier: o.tracking_carrier,
      tracking_url: o.tracking_url,
      paddle_mode: o.paddle_mode,
      created_at: o.created_at,
      downloadLinks: isPaid && token ? buildDownloadLinks(origin, token) : null,
    };
  });

  return c.json({ orders });
});

function safeParseItems(raw: unknown): Array<{ slug: string; name: string; qty: number; lineCurrencyCents: number }> {
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
