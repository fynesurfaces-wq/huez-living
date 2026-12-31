import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import { connectDB } from '@/lib/db';
import { mapTrackingStatus } from '@/lib/commerce/shiprocket';
import { sendOrderEmail } from '@/lib/email';
import { Customer, Order } from '@/models';

export const dynamic = 'force-dynamic';

const RANK: Record<string, number> = { Pending: 0, Confirmed: 1, Packed: 2, Shipped: 3, 'Out for delivery': 4, Delivered: 5, Returned: 6, Cancelled: 6 };
const safeEq = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Shiprocket tracking updates (URL avoids the word "shiprocket", which Shiprocket rejects). Authenticated with the x-api-key token you set in Shiprocket → Settings → API → Webhooks. */
export async function POST(req: NextRequest) {
  const expected = process.env.SHIPROCKET_WEBHOOK_TOKEN;
  const got = req.headers.get('x-api-key') ?? '';
  if (!expected || !safeEq(got, expected)) return new Response('unauthorised', { status: 401 });
  const raw = await req.text();
  if (raw.length > 100_000) return new Response('too large', { status: 413 });
  let p: { awb?: string | number; current_status?: string; shipment_status?: string; etd?: string; courier_name?: string };
  try { p = JSON.parse(raw); } catch { return new Response('ok', { status: 200 }); }
  const awb = p.awb ? String(p.awb).slice(0, 40) : '';
  const next = mapTrackingStatus(String(p.current_status ?? p.shipment_status ?? ''));
  if (!awb) return new Response('ok', { status: 200 });
  try {
    await connectDB();
    const o = await Order.findOne({ 'shipment.awb': awb });
    if (!o) return new Response('ok', { status: 200 });
    o.set('shipment.status', String(p.current_status ?? '').slice(0, 60));
    o.set('shipment.lastEventAt', new Date());
    if (p.etd && !Number.isNaN(Date.parse(p.etd))) o.set('shipment.eta', new Date(p.etd));
    let emailKind: 'shipped' | 'delivered' | null = null;
    if (next && RANK[next] > (RANK[o.status] ?? 0) && o.status !== 'Cancelled') {
      const wasShipped = RANK[o.status] >= RANK.Shipped;
      o.status = next;
      o.history.push({ status: next, note: `Courier update: ${String(p.current_status).slice(0, 80)}`, by: 'Shiprocket', at: new Date() });
      if (next === 'Delivered' && o.payment?.method === 'cod' && o.payment.status === 'Pending') {
        o.set('payment.status', 'Paid');
        o.set('payment.paidAt', new Date());
        await Customer.updateOne({ _id: o.customer }, { $inc: { totalSpent: o.total } });
      }
      emailKind = next === 'Delivered' ? 'delivered' : next === 'Shipped' && !wasShipped ? 'shipped' : null;
    }
    await o.save();
    if (emailKind) await sendOrderEmail(emailKind, String(o._id));
    return new Response('ok', { status: 200 });
  } catch (e) {
    console.error('[webhook:shiprocket] failed', e);
    return new Response('ok', { status: 200 }); // Shiprocket expects 200; it will resend later events
  }
}
