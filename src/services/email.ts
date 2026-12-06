import type { Env } from '../types';

export interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}

export async function sendEmail(
  env: Env,
  params: SendEmailParams
): Promise<{ sent: boolean; provider: string; error?: string }> {
  const from = env.EMAIL_FROM || 'Quietfold <onboarding@resend.dev>';

  if (!env.RESEND_API_KEY) {
    return {
      sent: false,
      provider: 'none',
      error: 'RESEND_API_KEY secret is not configured yet.',
    };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        ...(params.replyTo ? { reply_to: params.replyTo } : {}),
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return { sent: false, provider: 'resend', error: `Resend ${res.status}: ${errText}` };
    }
    return { sent: true, provider: 'resend' };
  } catch (err) {
    return {
      sent: false,
      provider: 'resend',
      error: err instanceof Error ? err.message : 'Email send failed',
    };
  }
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendOrderConfirmationEmails(
  env: Env,
  params: {
    orderId: string;
    customerEmail: string;
    customerName: string | null;
    itemsSummary: string;
    amountDisplay: string;
    fulfillmentType: string;
    shippingCountry: string;
    mode: string;
    appUrl: string;
    downloadLinks: { a4: string; letter: string } | null;
  }
): Promise<void> {
  const ownerEmail = env.OWNER_EMAIL || 'avivashke95@gmail.com';
  const baseUrl = params.appUrl.replace(/\/+$/, '');
  const portalUrl = `${baseUrl}/?order=${encodeURIComponent(params.orderId)}#orders`;
  const modeTag = params.mode === 'demo' ? ' [DEMO]' : '';

  const downloadHtml = params.downloadLinks
    ? `
      <div style="margin:20px 0;padding:16px;background:#fbf8f1;border:1px solid #ded2bf;border-radius:10px">
        <p style="margin:0 0 10px;font-weight:700;color:#23201c">Your Instant Printable PDFs (A4 &amp; US Letter):</p>
        <p style="margin:0 0 8px"><a href="${params.downloadLinks.a4}" style="color:#9e432b;font-weight:600">Download A4 Edition (International) &rarr;</a></p>
        <p style="margin:0"><a href="${params.downloadLinks.letter}" style="color:#9e432b;font-weight:600">Download US Letter Edition &rarr;</a></p>
      </div>
    `
    : '';

  const printNote =
    params.fulfillmentType === 'print_and_digital'
      ? `<p style="color:#3d3831">Your <strong>Printed &amp; Bound Global Edition</strong> for <strong>${escapeHtml(params.shippingCountry)}</strong> is now queued with our regional print hub. We will email your courier tracking number as soon as it dispatches (typically within 1–2 business days).</p>`
      : '';

  await Promise.all([
    sendEmail(env, {
      to: ownerEmail,
      subject: `[Quietfold ORDER${modeTag}] ${params.amountDisplay} — ${params.itemsSummary}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:620px;color:#23201c;line-height:1.55">
          <h2 style="margin-bottom:6px">New Paid Order on Quietfold${modeTag}</h2>
          <p><strong>Order ID:</strong> ${escapeHtml(params.orderId)}</p>
          <p><strong>Customer:</strong> ${escapeHtml(params.customerName || 'Guest')} (${escapeHtml(params.customerEmail)})</p>
          <p><strong>Items:</strong> ${escapeHtml(params.itemsSummary)}</p>
          <p><strong>Fulfillment:</strong> ${escapeHtml(params.fulfillmentType)} (${escapeHtml(params.shippingCountry)})</p>
          <p><strong>Total Paid:</strong> ${escapeHtml(params.amountDisplay)}</p>
          <p style="margin-top:18px"><a href="${baseUrl}/admin" style="color:#9e432b;font-weight:700">Open Admin Dashboard to manage &amp; add tracking &rarr;</a></p>
        </div>
      `,
    }),
    sendEmail(env, {
      to: params.customerEmail,
      subject: `Order Confirmed (${params.orderId}) — Your Quietfold Planners Are Ready`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:620px;color:#23201c;line-height:1.6">
          <h2 style="margin-bottom:6px">Thank you for your Quietfold order!</h2>
          <p>Hi ${escapeHtml(params.customerName || 'there')}, we have received your payment of <strong>${escapeHtml(params.amountDisplay)}</strong> for <strong>${escapeHtml(params.itemsSummary)}</strong>.</p>
          <p><strong>Order ID:</strong> <code>${escapeHtml(params.orderId)}</code></p>
          ${downloadHtml}
          ${printNote}
          <p>Track your order, shipping updates, and re-download links anytime in your Customer Portal:</p>
          <p><a href="${portalUrl}" style="display:inline-block;padding:10px 18px;background:#23201c;color:#fbf8f1;text-decoration:none;border-radius:999px;font-weight:600">Open My Orders Portal</a></p>
          <p style="font-size:12px;color:#5c544b;margin-top:24px">Questions? Reply to this email or message us on WhatsApp (+972-58-673-5953). Protected by our 30-day money-back guarantee.</p>
        </div>
      `,
    }),
  ]);
}

export async function sendTrackingUpdateEmail(
  env: Env,
  params: {
    orderId: string;
    customerEmail: string;
    customerName: string | null;
    status: string;
    trackingNumber: string | null;
    trackingCarrier: string | null;
    trackingUrl: string | null;
    appUrl: string;
  }
): Promise<{ sent: boolean; provider: string; error?: string }> {
  const baseUrl = params.appUrl.replace(/\/+$/, '');
  const portalUrl = `${baseUrl}/?order=${encodeURIComponent(params.orderId)}#orders`;

  return sendEmail(env, {
    to: params.customerEmail,
    subject: `Order ${params.orderId} Update: ${params.status.toUpperCase()}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:620px;color:#23201c;line-height:1.6">
        <h2>Your Quietfold Order Status Updated</h2>
        <p>Hi ${escapeHtml(params.customerName || 'there')},</p>
        <p>Your order <strong>${escapeHtml(params.orderId)}</strong> is now marked as <strong>${escapeHtml(params.status)}</strong>.</p>
        ${
          params.trackingNumber
            ? `<p><strong>Carrier:</strong> ${escapeHtml(params.trackingCarrier || 'Global Courier')}<br/><strong>Tracking Number:</strong> <code>${escapeHtml(params.trackingNumber)}</code>${
                params.trackingUrl
                  ? `<br/><a href="${escapeHtml(params.trackingUrl)}" style="color:#9e432b;font-weight:600">Track Parcel Live &rarr;</a>`
                  : ''
              }</p>`
            : ''
        }
        <p><a href="${portalUrl}" style="color:#9e432b;font-weight:600">View full order details &amp; downloads &rarr;</a></p>
      </div>
    `,
  });
}

export async function buildAndSendDailyDigest(env: Env): Promise<{
  sent: boolean;
  provider: string;
  error?: string;
  summary: Record<string, unknown>;
}> {
  const ownerEmail = env.OWNER_EMAIL || 'avivashke95@gmail.com';
  const appUrl = (env.APP_URL || 'https://quietfold.avivashke95.workers.dev').replace(/\/+$/, '');

  const [eventCounts, topCountries, topClicks, recentOrders, recentContacts, recentAi] =
    await Promise.all([
      env.DB.prepare(
        `SELECT event_type, COUNT(*) as cnt
         FROM analytics_events
         WHERE created_at >= datetime('now', '-24 hours')
         GROUP BY event_type`
      ).all<{ event_type: string; cnt: number }>(),
      env.DB.prepare(
        `SELECT country, COUNT(*) as cnt
         FROM analytics_events
         WHERE created_at >= datetime('now', '-24 hours') AND event_type = 'pageview'
         GROUP BY country
         ORDER BY cnt DESC
         LIMIT 8`
      ).all<{ country: string; cnt: number }>(),
      env.DB.prepare(
        `SELECT label, COUNT(*) as cnt
         FROM analytics_events
         WHERE created_at >= datetime('now', '-24 hours')
           AND event_type IN ('click', 'product_view', 'add_to_cart', 'whatsapp_click')
         GROUP BY label
         ORDER BY cnt DESC
         LIMIT 8`
      ).all<{ label: string; cnt: number }>(),
      env.DB.prepare(
        `SELECT id, customer_email, fulfillment_type, shipping_country, amount_cents, currency, status, paddle_mode, created_at
         FROM orders
         WHERE created_at >= datetime('now', '-24 hours')
         ORDER BY created_at DESC`
      ).all<{
        id: string;
        customer_email: string;
        fulfillment_type: string;
        shipping_country: string;
        amount_cents: number;
        currency: string;
        status: string;
        paddle_mode: string;
        created_at: string;
      }>(),
      env.DB.prepare(
        `SELECT name, email, subject, message, created_at
         FROM contact_messages
         WHERE created_at >= datetime('now', '-24 hours')
         ORDER BY created_at DESC`
      ).all<{ name: string; email: string; subject: string; message: string; created_at: string }>(),
      env.DB.prepare(
        `SELECT product_name, content_type, provider, created_at
         FROM generated_content
         WHERE created_at >= datetime('now', '-24 hours')
         ORDER BY created_at DESC
         LIMIT 10`
      ).all<{ product_name: string; content_type: string; provider: string; created_at: string }>(),
    ]);

  const counts: Record<string, number> = {};
  for (const row of eventCounts.results || []) {
    counts[row.event_type] = Number(row.cnt || 0);
  }

  const pageviews = counts.pageview || 0;
  const clicks = (counts.click || 0) + (counts.product_view || 0) + (counts.add_to_cart || 0);
  const checkoutStarts = (counts.checkout_open || 0) + (counts.checkout_submit || 0);
  const whatsappClicks = counts.whatsapp_click || 0;
  const pdfDownloads = counts.pdf_download || 0;
  const ordersList = recentOrders.results || [];
  const contactsList = recentContacts.results || [];
  const countriesList = topCountries.results || [];
  const clicksList = topClicks.results || [];
  const aiList = recentAi.results || [];

  const totalRevenueCents = ordersList
    .filter((o) => !['pending', 'canceled', 'refunded'].includes(o.status))
    .reduce((acc, o) => acc + Number(o.amount_cents || 0), 0);

  const dateStr = new Date().toISOString().slice(0, 10);
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:680px;margin:0 auto;color:#23201c;line-height:1.55">
      <h2 style="margin-bottom:4px">Quietfold — Daily Storefront Digest (${dateStr})</h2>
      <p style="color:#5c544b;margin-top:0">Last 24 hours on <a href="${appUrl}" style="color:#9e432b">${appUrl}</a></p>

      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <tr>
          <td style="padding:12px;border:1px solid #ded2bf;background:#fbf8f1;text-align:center"><strong>${pageviews}</strong><br/><span style="font-size:12px;color:#5c544b">Pageviews</span></td>
          <td style="padding:12px;border:1px solid #ded2bf;background:#fbf8f1;text-align:center"><strong>${clicks}</strong><br/><span style="font-size:12px;color:#5c544b">Product Clicks</span></td>
          <td style="padding:12px;border:1px solid #ded2bf;background:#fbf8f1;text-align:center"><strong>${checkoutStarts}</strong><br/><span style="font-size:12px;color:#5c544b">Checkout Starts</span></td>
          <td style="padding:12px;border:1px solid #ded2bf;background:#fbf8f1;text-align:center"><strong>${whatsappClicks}</strong><br/><span style="font-size:12px;color:#5c544b">WhatsApp Clicks</span></td>
          <td style="padding:12px;border:1px solid #ded2bf;background:#fbf8f1;text-align:center"><strong>${ordersList.length}</strong><br/><span style="font-size:12px;color:#5c544b">Orders</span></td>
        </tr>
      </table>

      <h3>Orders (${ordersList.length}) — Paid Volume: $${(totalRevenueCents / 100).toFixed(2)} · PDF Downloads: ${pdfDownloads}</h3>
      ${
        ordersList.length === 0
          ? '<p style="color:#5c544b">No new orders in the last 24 hours.</p>'
          : `<ul>${ordersList
              .map(
                (o) =>
                  `<li><strong>${escapeHtml(o.id)}</strong> (${escapeHtml(o.customer_email)}) — ${(o.amount_cents / 100).toFixed(2)} ${escapeHtml(o.currency)} · ${escapeHtml(o.fulfillment_type)} (${escapeHtml(o.shipping_country)}) · <em>${escapeHtml(o.status)}</em></li>`
              )
              .join('')}</ul>`
      }

      <h3>Top Visitor Countries</h3>
      <p>${countriesList.length ? countriesList.map((c) => `${escapeHtml(c.country)}: ${c.cnt}`).join(' · ') : 'No visitor data yet.'}</p>

      <h3>Top Clicked Products &amp; Buttons</h3>
      <p>${clicksList.length ? clicksList.map((c) => `${escapeHtml(c.label || 'Button')}: ${c.cnt}`).join(' · ') : 'No clicks recorded yet.'}</p>

      <h3>Contact Messages (${contactsList.length})</h3>
      ${
        contactsList.length === 0
          ? '<p style="color:#5c544b">No new contact messages in the last 24 hours.</p>'
          : `<ul>${contactsList
              .map(
                (m) =>
                  `<li><strong>${escapeHtml(m.name)}</strong> (${escapeHtml(m.email)}) [${escapeHtml(m.subject)}]: ${escapeHtml(m.message)}</li>`
              )
              .join('')}</ul>`
      }

      <h3>AI Marketing Kits Generated (${aiList.length})</h3>
      ${
        aiList.length === 0
          ? '<p style="color:#5c544b">No AI generations in the last 24 hours.</p>'
          : `<ul>${aiList
              .map((a) => `<li><strong>${escapeHtml(a.product_name)}</strong> (${escapeHtml(a.content_type)}) via <code>${escapeHtml(a.provider)}</code></li>`)
              .join('')}</ul>`
      }

      <p style="margin-top:24px;font-size:12px;color:#5c544b">
        Manage orders, update tracking numbers &amp; reply to customers in your <a href="${appUrl}/admin" style="color:#9e432b">Admin Dashboard</a>.
      </p>
    </div>
  `;

  const result = await sendEmail(env, {
    to: ownerEmail,
    subject: `[Quietfold Daily] ${pageviews} views · ${checkoutStarts} checkouts · ${ordersList.length} orders (${dateStr})`,
    html,
  });

  return {
    ...result,
    summary: {
      pageviews,
      clicks,
      checkoutStarts,
      whatsappClicks,
      pdfDownloads,
      orders: ordersList.length,
      contacts: contactsList.length,
      aiGenerations: aiList.length,
      totalRevenueCents,
    },
  };
}
