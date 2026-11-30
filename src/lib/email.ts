import { SITE } from "./site";
import { hasEmail } from "./integrations";

type DeliveryEmail = {
  to: string;
  orderId: string;
  items: { name: string; price: number }[];
  total: number;
  links: { name: string; url: string }[];
};

function html(d: DeliveryEmail): string {
  const rows = d.items
    .map(
      (i) =>
        `<tr><td style="padding:6px 0;color:#2b2822">${i.name}</td><td align="right" style="padding:6px 0;color:#2b2822">$${(i.price / 100).toFixed(2)}</td></tr>`,
    )
    .join("");

  const links = d.links
    .map(
      (l) =>
        `<p style="margin:0 0 10px"><a href="${l.url}" style="display:inline-block;background:#23201c;color:#f7f1e7;padding:12px 18px;border-radius:999px;text-decoration:none;font-size:14px">Download ${l.name}</a></p>`,
    )
    .join("");

  return `<!doctype html><html><body style="margin:0;background:#f7f1e7;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px">
    <p style="letter-spacing:.22em;font-size:11px;font-weight:700;color:#b5543a;margin:0 0 18px">QUIETFOLD</p>
    <h1 style="font-family:Georgia,serif;font-size:26px;line-height:1.25;color:#23201c;margin:0 0 12px">Your files are ready</h1>
    <p style="color:#5a5248;font-size:14px;line-height:1.6;margin:0 0 22px">
      Thank you — order <strong>${d.orderId.slice(-8).toUpperCase()}</strong>. Print a page whenever you need it; nothing expires.
    </p>
    ${links}
    <p style="color:#8a8178;font-size:12px;line-height:1.6;margin:20px 0 6px">Both A4 and US Letter are included — pick the size on the download page.</p>
    <hr style="border:none;border-top:1px solid #e3d7c3;margin:22px 0" />
    <table style="width:100%;font-size:13px">
      ${rows}
      <tr><td style="padding:10px 0;border-top:1px solid #e3d7c3;font-weight:700;color:#23201c">Total</td>
      <td align="right" style="padding:10px 0;border-top:1px solid #e3d7c3;font-weight:700;color:#23201c">$${(d.total / 100).toFixed(2)}</td></tr>
    </table>
    <p style="color:#8a8178;font-size:11px;line-height:1.7;margin:22px 0 0">
      Personal-use licence. Not for resale. ${SITE.guaranteeDays}-day money-back guarantee — just reply to this email.
      Questions: ${SITE.supportEmail}
    </p>
  </div></body></html>`;
}

/** Sends the delivery email through Resend. Silently no-ops when unconfigured. */
export async function sendDeliveryEmail(d: DeliveryEmail): Promise<boolean> {
  if (!hasEmail()) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM || `${SITE.name} <${SITE.supportEmail}>`,
        to: [d.to],
        subject: `Your Quietfold files${d.items.length > 1 ? " (and your bonus)" : ""}`,
        html: html(d),
      }),
    });
    if (!response.ok) {
      console.error("resend_failed", response.status, await response.text());
      return false;
    }
    return true;
  } catch (error) {
    console.error("resend_error", error);
    return false;
  }
}

/** Adds the visitor to a Resend audience when one is configured. */
export async function addSubscriber(email: string): Promise<boolean> {
  const audience = process.env.RESEND_AUDIENCE_ID;
  if (!hasEmail() || !audience) return false;
  try {
    const response = await fetch(`https://api.resend.com/audiences/${audience}/contacts`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, unsubscribed: false }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
