import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import { connectDB } from '@/lib/db';
import { syncCashfree } from '@/lib/commerce/orders';
import { Order } from '@/models';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Vercel Cron (see vercel.json): daily, re-check unpaid online orders
 * older than 20 min with Cashfree. Paid ones are confirmed; abandoned ones
 * (45 min+) are cancelled and their stock and coupon returned.
 * Protected by CRON_SECRET (Vercel sends it as a Bearer token).
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization') ?? '';
  const want = `Bearer ${secret}`;
  if (!secret || auth.length !== want.length || !crypto.timingSafeEqual(Buffer.from(auth), Buffer.from(want))) return new Response('unauthorised', { status: 401 });
  await connectDB();
  const stale = await Order.find({ 'payment.method': 'cashfree', 'payment.status': 'Pending', status: 'Pending', createdAt: { $lt: new Date(Date.now() - 20 * 60_000) } }).select('_id').limit(100).lean();
  const results: Record<string, number> = {};
  for (const o of stale) {
    try {
      const r = (await syncCashfree(String(o._id), { expireIfStale: true })) ?? 'skip';
      results[r] = (results[r] ?? 0) + 1;
    } catch (e) {
      results.error = (results.error ?? 0) + 1;
      console.error('[cron] sync failed', o._id, e);
    }
  }
  return Response.json({ checked: stale.length, results });
}
