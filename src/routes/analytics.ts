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

function buildInstantChatReply(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('ship') || m.includes('deliver') || m.includes('track') || m.includes('משלוח')) {
    return 'Digital A4 & US Letter PDFs unlock instantly after payment (<10 sec). Printed & Bound editions ship from regional hubs in the US, UK, EU, Canada & Australia in 3–6 business days (free over $45). You can also track any order in the "My Orders" section right on this page. Our team has also received your note and will reply shortly!';
  }
  if (m.includes('refund') || m.includes('return') || m.includes('cancel') || m.includes('החזר')) {
    return 'Every Quietfold order is covered by our 30-day no-questions money-back guarantee. Just share your Order ID (QF-...) here or with your email and our team will process a full refund back to your card or PayPal within 1–2 business days.';
  }
  if (m.includes('ipad') || m.includes('goodnotes') || m.includes('a4') || m.includes('letter') || m.includes('print')) {
    return 'Every planner includes BOTH international A4 and US Letter vector PDFs, undated so you can reprint forever or import directly into Goodnotes, Notability, and reMarkable. We have forwarded your message to our studio team too!';
  }
  if (m.includes('bundle') || m.includes('discount') || m.includes('coupon') || m.includes('promo') || m.includes('הנחה')) {
    return 'Adding any 2+ planners automatically unlocks 15% off in your cart, or grab The Complete Collection to save 41%. You can also use promo code WELCOME10 at checkout for an extra 10% off!';
  }
  return 'Thanks for messaging Quietfold Studio! Your message has been delivered directly to our team (Aviv) and saved in our support desk — we typically reply within minutes. If you have not yet left your email or WhatsApp number below, add it so we can get right back to you.';
}

analyticsRoutes.post('/chat', async (c) => {
  try {
    const body = (await c.req.json()) as {
      name?: string;
      contact?: string;
      message?: string;
      topic?: string;
    };

    const message = (body.message || '').trim().slice(0, 1800);
    const name = (body.name || 'Store Visitor').trim().slice(0, 80) || 'Store Visitor';
    const contact = (body.contact || '').trim().slice(0, 140);
    const topic = (body.topic || 'On-Page Chat').trim().slice(0, 80);

    if (message.length < 2) {
      return c.json({ error: 'Please type a message.' }, 400);
    }

    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const digitsOnly = contact.replace(/[^\d]/g, '');
    const storedEmail = isEmail ? contact.toLowerCase() : contact || 'chat-visitor@quietfold.local';

    const id = `msg_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    await c.env.DB.prepare(
      `INSERT INTO contact_messages (id, name, email, order_id, subject, message)
       VALUES (?, ?, ?, NULL, ?, ?)`
    )
      .bind(id, name, storedEmail, `[Live Chat] ${topic}`, message)
      .run();

    const cf = (c.req.raw as unknown as { cf?: { country?: string } }).cf;
    const evtId = `evt_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    await c.env.DB.prepare(
      `INSERT INTO analytics_events (id, event_type, label, path, country)
       VALUES (?, 'whatsapp_click', ?, '/#chat', ?)`
    )
      .bind(evtId, `chat_message:${topic}`, cf?.country || 'XX')
      .run();

    const ownerEmail = c.env.OWNER_EMAIL || 'avivashke95@gmail.com';
    const appUrl = (c.env.APP_URL || new URL(c.req.url).origin).replace(/\/+$/, '');
    const waReplyLink =
      !isEmail && digitsOnly.length >= 8
        ? `<p><a href="https://wa.me/${digitsOnly}" style="color:#1f8a4c;font-weight:700">Reply to customer on WhatsApp (+${digitsOnly}) &rarr;</a></p>`
        : '';

    c.executionCtx.waitUntil(
      sendEmail(c.env, {
        to: ownerEmail,
        ...(isEmail ? { replyTo: storedEmail } : {}),
        subject: `[Quietfold Live Chat] ${name}${contact ? ` (${contact})` : ''}`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;color:#23201c;line-height:1.55">
            <h3>New On-Page Chat Message on Quietfold</h3>
            <p><strong>Visitor:</strong> ${escapeHtml(name)}</p>
            <p><strong>Contact (Email / WhatsApp):</strong> ${escapeHtml(contact || 'Not provided yet')}</p>
            <p><strong>Country:</strong> ${escapeHtml(cf?.country || 'XX')}</p>
            <p><strong>Message:</strong></p>
            <blockquote style="border-left:3px solid #1f8a4c;padding-left:12px;color:#3d3831">${escapeHtml(message).replace(/\n/g, '<br/>')}</blockquote>
            ${waReplyLink}
            <p style="margin-top:16px"><a href="${appUrl}/admin" style="color:#9e432b">Open Admin Dashboard &rarr;</a></p>
          </div>
        `,
      }).catch(() => {})
    );

    return c.json({
      ok: true,
      id,
      reply: buildInstantChatReply(message),
    });
  } catch (err) {
    return c.json({ error: err instanceof Error ? err.message : 'Unable to send chat message.' }, 400);
  }
});
