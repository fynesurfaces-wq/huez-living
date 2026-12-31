import type { NextRequest } from 'next/server';
import { connectDB } from '@/lib/db';
import { verifyCfSignature } from '@/lib/commerce/cashfree';
import { syncCashfree } from '@/lib/commerce/orders';
import { Order } from '@/models';

export const dynamic = 'force-dynamic';

/**
 * Cashfree → us. 1) verify the HMAC signature on the RAW body, 2) refuse stale
 * timestamps, 3) ignore the payload's claims and re-read the order status from
 * Cashfree's API before changing anything. Always idempotent.
 */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (raw.length > 200_000) return new Response('too large', { status: 413 });
  if (!verifyCfSignature(raw, req.headers.get('x-webhook-timestamp'), req.headers.get('x-webhook-signature'))) {
    console.warn('[webhook:cashfree] bad signature');
    return new Response('invalid signature', { status: 401 });
  }
  let cfOrderId: string | undefined;
  try {
    cfOrderId = JSON.parse(raw)?.data?.order?.order_id;
  } catch {
    return new Response('bad json', { status: 400 });
  }
  if (!cfOrderId || !/^HZ\d{1,12}$/.test(cfOrderId)) return new Response('ignored', { status: 200 });
  try {
    await connectDB();
    const o = await Order.findOne({ 'payment.cfOrderId': cfOrderId }).select('_id').lean();
    if (o) await syncCashfree(String(o._id));
    return new Response('ok', { status: 200 });
  } catch (e) {
    console.error('[webhook:cashfree] failed', e);
    return new Response('retry', { status: 500 }); // Cashfree retries
  }
}
