import crypto from 'node:crypto';
import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { connectDB } from '@/lib/db';
import { DEMO } from '@/lib/store/data';
import { pageMeta } from '@/lib/store/seo';
import { syncCashfree } from '@/lib/commerce/orders';
import { cfMode } from '@/lib/commerce/cashfree';
import { formatDate, formatINR } from '@/lib/utils';
import { Order } from '@/models';
import { OrderStatusClient } from '@/components/store/OrderStatusClient';
import { StoreBanner } from '@/components/store/StoreBanner';

export const metadata = pageMeta({ title: 'Your order', path: '/checkout/success', noindex: true });
type Props = { searchParams: Promise<{ order?: string; key?: string }> };

const same = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Opened from Cashfree's return URL and from order emails. Needs order number + secret key. */
export default async function OrderPage({ searchParams }: Props) {
  const { order, key } = await searchParams;
  const n = Number(order);
  if (DEMO || !Number.isInteger(n) || !key || key.length > 64) return <Missing />;
  await connectDB();
  let o = await Order.findOne({ orderNumber: n }).select('+accessKey +payment.sessionId').lean();
  if (!o || !same(String(o.accessKey), key)) return <Missing />;

  // Never trust the redirect alone — confirm with Cashfree
  if (o.payment?.method === 'cashfree' && o.payment.status === 'Pending') {
    try { await syncCashfree(String(o._id)); } catch (e) { console.error('[success] sync failed', e); }
    o = (await Order.findById(o._id).select('+accessKey +payment.sessionId').lean())!;
  }

  const paid = o.payment?.status === 'Paid';
  const cod = o.payment?.method === 'cod';
  const failed = o.status === 'Cancelled' && !paid;
  const pending = !paid && !cod && !failed;
  const state = paid || (cod && !failed) ? 'ok' : failed ? 'failed' : 'pending';
  const a = o.shippingAddress;

  return (
    <section className="container max-w-3xl py-8 sm:py-14">
      <StoreBanner compact eyebrow="Huez Living" title="Order status" />
      <OrderStatusClient state={state} retry={pending && o.payment?.sessionId ? { sessionId: o.payment.sessionId, mode: cfMode() } : undefined} />
      <div className="text-center">
        {state === 'ok' ? <CheckCircle2 className="mx-auto h-14 w-14 text-sage-600" strokeWidth={1.4} /> : state === 'failed' ? <XCircle className="mx-auto h-14 w-14 text-terracotta" strokeWidth={1.4} /> : <Clock className="mx-auto h-14 w-14 text-brass" strokeWidth={1.4} />}
        <p className="eyebrow mt-6">Order #{o.orderNumber}</p>
        <h2 className="mt-3 font-display text-display-md font-medium text-ink">
          {state === 'ok' ? 'Thank you — your order is confirmed' : state === 'failed' ? 'Payment not completed' : 'Confirming your payment…'}
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-ink-soft">
          {state === 'ok' && (cod ? `Please keep ${formatINR(o.total)} ready in cash. We'll email ${o.email} when it ships.` : `We've emailed a confirmation to ${o.email}.`)}
          {state === 'failed' && 'No money was taken, or any amount debited will be auto-reversed by your bank. Your bag is still saved — you can try again.'}
          {state === 'pending' && 'This usually takes a few seconds. You can safely keep this page open.'}
        </p>
        {state === 'failed' && <Link href="/checkout" className="btn-primary mt-8">Try again</Link>}
      </div>

      <div className="mt-12 rounded-[1.75rem] bg-paper p-6 sm:p-8">
        <ul className="divide-y divide-sand">
          {o.items.map((i, k) => (
            <li key={k} className="flex items-center gap-4 py-4">
              <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-sand">{i.image && <Image src={i.image} alt={i.name ?? ''} fill sizes="56px" className="object-cover" />}</div>
              <div className="flex-1 text-sm"><p className="font-medium text-ink">{i.name}</p><p className="text-xs text-muted-foreground">{i.variantName ? `${i.variantName} · ` : ''}Qty {i.qty}</p></div>
              <p className="text-sm tabular-nums">{formatINR(i.lineTotal ?? 0)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-sand pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-ink-soft">Shipping</dt><dd>{o.shippingFee ? formatINR(o.shippingFee) : 'Free'}</dd></div>
          {!!o.discount?.amount && <div className="flex justify-between"><dt className="text-ink-soft">Discount</dt><dd>− {formatINR(o.discount.amount)}</dd></div>}
          {!!o.codFee && <div className="flex justify-between"><dt className="text-ink-soft">COD fee</dt><dd>{formatINR(o.codFee)}</dd></div>}
          <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd>{formatINR(o.total)}</dd></div>
        </dl>
        <div className="mt-6 grid gap-6 border-t border-sand pt-6 text-sm sm:grid-cols-2">
          <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Delivering to</p><p className="mt-2 leading-relaxed text-ink-soft">{a?.name}<br />{a?.line1}{a?.line2 ? `, ${a.line2}` : ''}<br />{a?.city}, {a?.state} {a?.pincode}</p></div>
          <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Status</p><p className="mt-2 text-ink-soft">{o.status}{o.shipment?.awb ? ` · ${o.shipment.courier ?? 'Courier'} ${o.shipment.awb}` : ''}<br />Placed {formatDate(o.createdAt, true)}</p>{o.shipment?.trackingUrl && <a href={o.shipment.trackingUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-brass underline">Track parcel</a>}</div>
        </div>
      </div>
      <p className="mt-8 text-center text-sm text-muted-foreground">Bookmark this page to check your order any time, or use <Link href="/track-order" className="text-brass underline">Track order</Link>.</p>
    </section>
  );
}

function Missing() {
  return (
    <section className="container max-w-3xl py-8 text-center sm:py-14">
      <StoreBanner compact eyebrow="Order support" title="We couldn’t open that order" />
      <p className="mt-4 text-ink-soft">Use the link in your confirmation email, or look it up with your order number and email.</p>
      <Link href="/track-order" className="btn-primary mt-8">Track an order</Link>
    </section>
  );
}
