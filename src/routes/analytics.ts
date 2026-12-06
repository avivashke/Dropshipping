import { Hono } from 'hono';
import type { Env } from '../types';
import { escapeHtml, sendEmail } from '../services/email';

export const analyticsRoutes = new Hono<{ Bindings: Env }>();

const ALLOWED_EVENTS = new Set([
  'pageview',
  'click',
  'product_view',
  'add_to_cart',
  'checkout_open',
  'checkout_submit',
  'whatsapp_click',
  'contact_submit',
  'ai_generate',
  'pdf_download',
]);

analyticsRoutes.post('/track', async (c) => {
  try {
    const body = (await c.req.json()) as {
      eventType?: string;
      label?: string;
      path?: string;
      referrer?: string;
      meta?: Record<string, unknown>;
    };

    const eventType =
      body.eventType && ALLOWED_EVENTS.has(body.eventType) ? body.eventType : 'click';
    const label = (body.label || '').trim().slice(0, 140) || null;
    const path = (body.path || '/').trim().slice(0, 200);
    const referrer = (body.referrer || '').trim().slice(0, 240) || null;
    const metaJson = body.meta ? JSON.stringify(body.meta).slice(0, 600) : null;

    const cf = (c.req.raw as unknown as { cf?: { country?: string } }).cf;
    const country = cf?.country || 'XX';
    const id = `evt_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;

    await c.env.DB.prepare(
      `INSERT INTO analytics_events (id, event_type, label, path, country, referrer, meta_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(id, eventType, label, path, country, referrer, metaJson)
      .run();

    return c.json({ ok: true, id, country });
  } catch {
    return c.json({ ok: false }, 400);
  }
});

analyticsRoutes.post('/contact', async (c) => {
  try {
    const body = (await c.req.json()) as {
      name?: string;
      email?: string;
      orderId?: string;
      subject?: string;
      message?: string;
    };

    const name = (body.name || '').trim().slice(0, 100);
    const email = (body.email || '').trim().toLowerCase().slice(0, 160);
    const orderId = (body.orderId || '').trim().slice(0, 40);
    const subject = (body.subject || 'Storefront Inquiry').trim().slice(0, 120);
    const message = (body.message || '').trim().slice(0, 2500);

    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
      return c.json({ error: 'Please enter your name, a valid email address, and your message.' }, 400);
    }

    const id = `msg_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    await c.env.DB.prepare(
      `INSERT INTO contact_messages (id, name, email, order_id, subject, message)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(id, name, email, orderId || null, subject, message)
      .run();

    const cf = (c.req.raw as unknown as { cf?: { country?: string } }).cf;
    const evtId = `evt_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    await c.env.DB.prepare(
      `INSERT INTO analytics_events (id, event_type, label, path, country)
       VALUES (?, 'contact_submit', ?, '/#contact', ?)`
    )
      .bind(evtId, email, cf?.country || 'XX')
      .run();

    const ownerEmail = c.env.OWNER_EMAIL || 'avivashke95@gmail.com';
    const appUrl = (c.env.APP_URL || new URL(c.req.url).origin).replace(/\/+$/, '');

    await sendEmail(c.env, {
      to: ownerEmail,
      replyTo: email,
      subject: `[Quietfold Contact] ${subject} — from ${name}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;color:#23201c;line-height:1.55">
          <h3>New Contact Message on Quietfold</h3>
          <p><strong>Name:</strong> ${escapeHtml(name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(email)}</p>
          ${orderId ? `<p><strong>Order ID:</strong> ${escapeHtml(orderId)}</p>` : ''}
          <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
          <p><strong>Country:</strong> ${escapeHtml(cf?.country || 'XX')}</p>
          <p><strong>Message:</strong></p>
          <blockquote style="border-left:3px solid #9e432b;padding-left:12px;color:#3d3831">${escapeHtml(message).replace(/\n/g, '<br/>')}</blockquote>
          <p style="margin-top:16px"><a href="${appUrl}/admin" style="color:#9e432b">Open Admin Dashboard &rarr;</a></p>
        </div>
      `,
    });

    return c.json({ ok: true, id });
  } catch (err) {
    return c.json({ error: err instanceof Error ? err.message : 'Unable to send message.' }, 400);
  }
});
