import { Hono } from 'hono';
import type { CartItemInput, Env, FulfillmentType, SupportedCurrency } from '../types';
import {
  CURRENCY_RATES,
  formatMoney,
  loadProductsFromDb,
  priceCart,
} from '../services/catalog';
import { capturePayPalOrder, createPayPalOrder } from '../services/paypal';
import {
  DOWNLOAD_TTL_DAYS,
  buildDownloadLinks,
  signDownloadToken,
} from '../services/token';
import { sendOrderConfirmationEmails } from '../services/email';

export const checkoutRoutes = new Hono<{ Bindings: Env }>();

async function rollbackPendingOrder(db: D1Database, orderId: string): Promise<void> {
  // Remove a pending order and its line items so a failed checkout start,
  // including a mid-batch write failure, does not leave an orphaned row.
  await db.prepare('DELETE FROM order_items WHERE order_id = ?').bind(orderId).run().catch(() => {});
  await db.prepare('DELETE FROM orders WHERE id = ?').bind(orderId).run().catch(() => {});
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

async function markOrderPaidAndNotify(
  env: Env,
  origin: string,
  orderId: string,
  captureId: string | null
): Promise<void> {
  const orderRow = await env.DB.prepare('SELECT * FROM orders WHERE id = ?')
    .bind(orderId)
    .first<Record<string, unknown>>();

  if (!orderRow) return;

  const alreadyPaid = ['paid', 'processing', 'shipped', 'delivered'].includes(
    String(orderRow.status)
  );
  const fulfillmentType = String(orderRow.fulfillment_type || 'digital');
  const nextStatus = fulfillmentType === 'print_and_digital' ? 'processing' : 'paid';

  await env.DB.prepare(
    `UPDATE orders
     SET status = CASE WHEN status = 'pending' THEN ? ELSE status END,
         paypal_capture_id = COALESCE(?, paypal_capture_id),
         updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(nextStatus, captureId, orderId)
    .run();

  if (alreadyPaid) return;

  const currency = String(orderRow.currency || 'USD') as SupportedCurrency;
  const amountCents = Number(orderRow.amount_cents || 0);
  const email = String(orderRow.customer_email || '');
  const customerName = orderRow.customer_name ? String(orderRow.customer_name) : null;
  const shippingCountry = String(orderRow.shipping_country || 'US');
  const items = safeParseItems(orderRow.items_json);
  const downloadToken = String(orderRow.download_token || '');

  await upsertCustomer(env.DB, {
    email,
    name: customerName,
    country: shippingCountry,
    currency,
    paidDeltaCents: amountCents,
  });

  const actId = `act_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const customerLabel = customerName ? `${customerName.split(/\s+/)[0]}.` : 'Verified Buyer';
  await env.DB.prepare(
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

  const itemsSummary = items
    .map((i) => `${i.name}${i.qty > 1 ? ` ×${i.qty}` : ''}`)
    .join(', ');
  const amountDisplay = `${formatMoney(amountCents, currency)} ${currency}`;
  const downloadLinks = downloadToken ? buildDownloadLinks(origin, downloadToken) : null;

  await sendOrderConfirmationEmails(env, {
    orderId,
    customerEmail: email,
    customerName,
    itemsSummary,
    amountDisplay,
    fulfillmentType,
    shippingCountry,
    mode: 'paypal',
    appUrl: origin,
    downloadLinks,
  });
}

checkoutRoutes.post('/checkout', async (c) => {
  let rollbackOrderId: string | null = null;
  let committed = false;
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
      return c.json(
        { error: 'Please enter a valid email address for receipts and instant PDF delivery.' },
        400
      );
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

    // Server-side authoritative pricing calculation (never trusts client totals)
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

    const paypalConfigured = Boolean(c.env.PAYPAL_CLIENT_ID && c.env.PAYPAL_CLIENT_SECRET);
    const paypalEnv = c.env.PAYPAL_ENV === 'live' ? 'live' : 'sandbox';

    const customerId = await upsertCustomer(c.env.DB, {
      email,
      name: customerName,
      country: shippingCountry,
      currency,
      paidDeltaCents: paypalConfigured ? 0 : priced.amountCents,
    });

    const initialStatus = paypalConfigured
      ? 'pending'
      : fulfillmentType === 'print_and_digital'
        ? 'processing'
        : 'paid';

    await c.env.DB.prepare(
      `INSERT INTO orders (
        id, customer_id, customer_email, customer_name, fulfillment_type,
        shipping_country, shipping_address, shipping_cents, subtotal_cents,
        discount_cents, amount_cents, currency, promo_code, items_json,
        status, payment_provider, paddle_mode, download_token, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paypal', ?, ?, ?)`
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
        paypalConfigured ? paypalEnv : 'demo',
        downloadToken,
        (body.notes || '').trim().slice(0, 500) || null
      )
      .run();

    rollbackOrderId = orderId;

    // Persist normalized order_items rows in D1
    const itemStatements: D1PreparedStatement[] = priced.items.map((item) => {
      const itemId = `oi_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
      return c.env.DB.prepare(
        `INSERT INTO order_items (
          id, order_id, product_slug, product_name, qty, unit_cents, line_cents, currency, fulfillment_type
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        itemId,
        orderId,
        item.slug,
        item.name,
        item.qty,
        item.unitCurrencyCents,
        item.lineCurrencyCents,
        currency,
        fulfillmentType
      );
    });
    if (itemStatements.length > 0) {
      await c.env.DB.batch(itemStatements);
    }

    // Track checkout submission analytics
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

    const itemsSummary = priced.items
      .map((i) => `${i.name}${i.qty > 1 ? ` ×${i.qty}` : ''}`)
      .join(', ');
    const amountDisplay = `${formatMoney(priced.amountCents, currency)} ${currency}`;

    // LIVE / SANDBOX PAYPAL CHECKOUT ORDERS V2 (Visa / Mastercard + PayPal)
    if (paypalConfigured && c.env.PAYPAL_CLIENT_ID && c.env.PAYPAL_CLIENT_SECRET) {
      try {
        const pp = await createPayPalOrder({
          clientId: c.env.PAYPAL_CLIENT_ID,
          clientSecret: c.env.PAYPAL_CLIENT_SECRET,
          env: paypalEnv,
          orderId,
          brandName: c.env.APP_NAME || 'Quietfold',
          description: `Quietfold Order ${orderId} — ${itemsSummary}`,
          fulfillmentType,
          amountCents: priced.amountCents,
          currency,
          returnUrl: `${origin}/api/paypal/return?order=${encodeURIComponent(orderId)}`,
          cancelUrl: `${origin}/?checkout=canceled&order=${encodeURIComponent(orderId)}`,
        });

        await c.env.DB.prepare(
          `UPDATE orders SET paypal_order_id = ?, updated_at = datetime('now') WHERE id = ?`
        )
          .bind(pp.paypalOrderId, orderId)
          .run();

        committed = true;
        return c.json({
          mode: 'paypal',
          paypalEnv,
          orderId,
          paypalOrderId: pp.paypalOrderId,
          checkoutUrl: pp.approveUrl,
          amountCents: priced.amountCents,
          currency,
        });
      } catch (err) {
        // Roll back the pending order (and its line items) so a failed PayPal
        // start or a mid-batch write does not leave an orphaned pending row.
        await rollbackPendingOrder(c.env.DB, orderId);
        return c.json(
          { error: err instanceof Error ? err.message : 'Unable to start PayPal checkout.' },
          400
        );
      }
    }

    // AUTOMATIC DEMO MODE (when PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET are not configured yet)
    await c.env.DB.prepare(
      `UPDATE orders SET paypal_order_id = ?, paypal_capture_id = ?, updated_at = datetime('now') WHERE id = ?`
    )
      .bind(`demo_${orderId}`, `demo_cap_${orderId}`, orderId)
      .run();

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

    committed = true;
    return c.json({
      mode: 'demo',
      orderId,
      status: initialStatus,
      amountCents: priced.amountCents,
      currency,
      checkoutUrl: `${origin}/?checkout=success&order=${encodeURIComponent(orderId)}&demo=1#orders`,
      downloadLinks,
      message:
        'Demo checkout completed (PayPal Live credentials not set yet). Your real A4 & US Letter PDFs are ready immediately.',
    });
  } catch (err) {
    // Roll back any pending order created during this request if it was not
    // committed (covers mid-batch and other mid-flow failures).
    if (rollbackOrderId && !committed) {
      await rollbackPendingOrder(c.env.DB, rollbackOrderId).catch(() => {});
    }
    return c.json(
      { error: err instanceof Error ? err.message : 'Unable to start checkout.' },
      400
    );
  }
});

// PayPal Checkout return route — securely captures payment server-side and updates D1
checkoutRoutes.get('/paypal/return', async (c) => {
  const orderId = (c.req.query('order') || '').trim();
  const paypalOrderId = (c.req.query('token') || '').trim();
  const origin = new URL(c.req.url).origin || c.env.APP_URL;

  if (!orderId || !paypalOrderId || !c.env.PAYPAL_CLIENT_ID || !c.env.PAYPAL_CLIENT_SECRET) {
    return c.redirect(`${origin}/?checkout=error#orders`);
  }

  try {
    const orderRow = await c.env.DB.prepare(
      'SELECT id, paypal_order_id FROM orders WHERE id = ?'
    )
      .bind(orderId)
      .first<{ id: string; paypal_order_id: string | null }>();

    if (!orderRow || (orderRow.paypal_order_id && orderRow.paypal_order_id !== paypalOrderId)) {
      return c.redirect(`${origin}/?checkout=error&order=${encodeURIComponent(orderId)}#orders`);
    }

    const paypalEnv = c.env.PAYPAL_ENV === 'live' ? 'live' : 'sandbox';
    const captured = await capturePayPalOrder(
      paypalOrderId,
      c.env.PAYPAL_CLIENT_ID,
      c.env.PAYPAL_CLIENT_SECRET,
      paypalEnv
    );

    if (captured.status === 'COMPLETED') {
      await markOrderPaidAndNotify(c.env, origin, orderId, captured.captureId);
      return c.redirect(`${origin}/?checkout=success&order=${encodeURIComponent(orderId)}#orders`);
    }

    return c.redirect(`${origin}/?checkout=pending&order=${encodeURIComponent(orderId)}#orders`);
  } catch {
    return c.redirect(`${origin}/?checkout=error&order=${encodeURIComponent(orderId)}#orders`);
  }
});

checkoutRoutes.get('/orders/:id', async (c) => {
  const id = c.req.param('id').trim();
  const order = await c.env.DB.prepare('SELECT * FROM orders WHERE UPPER(id) = UPPER(?)')
    .bind(id)
    .first<Record<string, unknown>>();

  if (!order) {
    return c.json(
      { error: 'Order not found. Double-check your Order ID (e.g. QF-...) or search by email.' },
      404
    );
  }

  const orderItemsRes = await c.env.DB.prepare(
    'SELECT id, product_slug, product_name, qty, unit_cents, line_cents, currency, fulfillment_type FROM order_items WHERE order_id = ?'
  )
    .bind(String(order.id))
    .all();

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
      order_items: orderItemsRes.results || [],
      status: order.status,
      payment_provider: order.payment_provider || 'paypal',
      paypal_order_id: order.paypal_order_id,
      paypal_capture_id: order.paypal_capture_id,
      tracking_number: order.tracking_number,
      tracking_carrier: order.tracking_carrier,
      tracking_url: order.tracking_url,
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
            amount_cents, currency, items_json, status, payment_provider,
            paypal_order_id, paypal_capture_id, tracking_number,
            tracking_carrier, tracking_url, download_token, created_at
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
      payment_provider: o.payment_provider || 'paypal',
      paypal_order_id: o.paypal_order_id,
      paypal_capture_id: o.paypal_capture_id,
      tracking_number: o.tracking_number,
      tracking_carrier: o.tracking_carrier,
      tracking_url: o.tracking_url,
      created_at: o.created_at,
      downloadLinks: isPaid && token ? buildDownloadLinks(origin, token) : null,
    };
  });

  return c.json({ orders });
});

function safeParseItems(
  raw: unknown
): Array<{ slug: string; name: string; qty: number; lineCurrencyCents: number }> {
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
