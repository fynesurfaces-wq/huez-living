import 'server-only';
import nodemailer from 'nodemailer';
import { Order, Setting } from '@/models';

/**
 * Transactional email through the store's authenticated SMTP mailbox. Sending is best-effort:
 * a failed email is logged on the order but never breaks checkout.
 * Every customer-supplied value is HTML-escaped.
 */
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const inr = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);
const SITE = () => (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

export async function sendEmail(to: string, subject: string, html: string) {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;
  const from = process.env.EMAIL_FROM || user;
  const port = Number(process.env.SMTP_PORT || 465);
  if (!host || !user || !pass || !from || !Number.isInteger(port) || port < 1 || port > 65535) {
    console.warn('[email] SMTP settings are incomplete — skipped:', subject);
    return false;
  }
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  try {
    await transporter.sendMail({
      from,
      to,
      subject,
      html,
      ...(process.env.EMAIL_REPLY_TO && { replyTo: process.env.EMAIL_REPLY_TO }),
    });
    return true;
  } catch (e) {
    console.error('[email] SMTP send failed', e);
    return false;
  } finally {
    transporter.close();
  }
}

function layout(store: string, title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#F7F2EA;font-family:Helvetica,Arial,sans-serif;color:#1C1A17">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FBF8F3;border-radius:16px;overflow:hidden">
<tr><td style="padding:28px 32px;border-bottom:1px solid #EFE7DA;font-family:Georgia,serif;font-size:26px">${esc(store.split(' ')[0])} <i style="color:#8C6A34">${esc(store.split(' ').slice(1).join(' '))}</i></td></tr>
<tr><td style="padding:32px"><h1 style="margin:0 0 16px;font-family:Georgia,serif;font-weight:normal;font-size:28px">${esc(title)}</h1>${body}</td></tr>
<tr><td style="padding:20px 32px;background:#1C1A17;color:#A8A29E;font-size:12px">Questions? Just reply to this email. · <a href="${SITE()}" style="color:#D2B27C">${esc(SITE().replace(/^https?:\/\//, ''))}</a></td></tr>
</table></td></tr></table></body></html>`;
}

type Kind = 'placed' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';

export async function sendOrderEmail(kind: Kind, orderId: string) {
  const [o, s] = await Promise.all([Order.findById(orderId).select('+accessKey').lean(), Setting.getStore()]);
  if (!o) return;
  const store = s.storeName || 'Huez Living';
  const link = `${SITE()}/checkout/success?order=${o.orderNumber}&key=${o.accessKey}`;
  const items = o.items
    .map((i) => `<tr><td style="padding:8px 0;font-size:14px">${esc(i.name)}${i.variantName ? ` <span style="color:#6B655B">· ${esc(i.variantName)}</span>` : ''} × ${i.qty}</td><td align="right" style="padding:8px 0;font-size:14px">${inr(i.lineTotal ?? 0)}</td></tr>`)
    .join('');
  const totals = `<table width="100%" style="border-top:1px solid #EFE7DA;margin-top:8px">${items}
<tr><td style="padding-top:12px;color:#6B655B;font-size:13px">Shipping</td><td align="right" style="padding-top:12px;font-size:13px">${o.shippingFee ? inr(o.shippingFee) : 'Free'}</td></tr>
${o.discount?.amount ? `<tr><td style="color:#6B655B;font-size:13px">Discount${o.discount.code ? ` (${esc(o.discount.code)})` : ''}</td><td align="right" style="font-size:13px">− ${inr(o.discount.amount)}</td></tr>` : ''}
${o.codFee ? `<tr><td style="color:#6B655B;font-size:13px">COD fee</td><td align="right" style="font-size:13px">${inr(o.codFee)}</td></tr>` : ''}
<tr><td style="padding-top:8px;font-weight:bold">Total</td><td align="right" style="padding-top:8px;font-weight:bold">${inr(o.total)}</td></tr></table>`;
  const btn = (label: string, href: string) => `<p style="margin:28px 0 0"><a href="${href}" style="display:inline-block;background:#1C1A17;color:#F7F2EA;padding:14px 26px;border-radius:999px;text-decoration:none;font-size:13px;letter-spacing:1px">${esc(label)}</a></p>`;
  const a = o.shippingAddress;
  const addr = a ? `<p style="font-size:13px;color:#3B3731;line-height:1.6;margin-top:24px"><b>Delivering to</b><br>${esc(a.name)}<br>${esc(a.line1)}${a.line2 ? `, ${esc(a.line2)}` : ''}<br>${esc(a.city)}, ${esc(a.state)} ${esc(a.pincode)}</p>` : '';

  const msg: Record<Kind, [string, string]> = {
    placed: [`Order #${o.orderNumber} confirmed`, `<p style="font-size:15px;line-height:1.6">Thank you, ${esc(a?.name?.split(' ')[0] ?? '')}! ${o.payment?.method === 'cod' ? `Your order is placed — please keep <b>${inr(o.total)}</b> ready for cash on delivery.` : 'We have received your payment.'} We'll email you as soon as it ships.</p>${totals}${addr}${btn('View your order', link)}`],
    shipped: [`Order #${o.orderNumber} is on its way`, `<p style="font-size:15px;line-height:1.6">Your order has shipped${o.shipment?.courier ? ` with <b>${esc(o.shipment.courier)}</b>` : ''}${o.shipment?.awb ? ` (AWB ${esc(o.shipment.awb)})` : ''}.</p>${o.shipment?.trackingUrl ? btn('Track your parcel', o.shipment.trackingUrl) : btn('View your order', link)}`],
    delivered: [`Order #${o.orderNumber} delivered`, `<p style="font-size:15px;line-height:1.6">Your order has been delivered. We hope it brings your space a beautiful new hue.${s.returns?.windowDays ? ` If anything isn't right, you can request a return within ${s.returns.windowDays} days.` : ''}</p>${btn('View your order', link)}`],
    cancelled: [`Order #${o.orderNumber} cancelled`, `<p style="font-size:15px;line-height:1.6">Your order has been cancelled.${o.payment?.status === 'Paid' ? ' Any amount paid will be refunded to the original payment method.' : ''} If you didn't expect this, reply to this email and we'll help.</p>`],
    refunded: [`Refund for order #${o.orderNumber}`, `<p style="font-size:15px;line-height:1.6">We've issued a refund of <b>${inr(o.payment?.refundedAmount ?? o.total)}</b>. Banks usually take 5–7 working days to show it.</p>`],
  };
  const [subject, body] = msg[kind];
  await sendEmail(o.email, `${subject} · ${store}`, layout(store, subject, body));

  if (kind === 'placed' && process.env.ADMIN_ALERT_EMAIL) {
    await sendEmail(process.env.ADMIN_ALERT_EMAIL, `New order #${o.orderNumber} · ${inr(o.total)} · ${o.payment?.method === 'cod' ? 'COD' : 'Paid'}`, layout(store, `New order #${o.orderNumber}`, `${totals}${addr}${btn('Open in admin', `${SITE()}/admin/orders?open=${o._id}`)}`));
  }
}
