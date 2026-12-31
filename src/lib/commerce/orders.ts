import 'server-only';
import crypto from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { ApiError } from '@/lib/errors';
import { Coupon, Customer, Order, Product, Setting, nextOrderNumber } from '@/models';
import { cashfreeConfigured, createCfOrder, getCfOrder, getCfPayments } from './cashfree';
import { priceCart, type CartInput, type Pricing, type PricingProduct, type PricingSettings, type PricedLine } from './pricing';
import { sendOrderEmail } from '@/lib/email';

const SITE = () => (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
export const cfOrderIdFor = (orderNumber: number) => `HZ${orderNumber}`;

// ── Pricing with live data ────────────────────────────────
export async function quote(lines: CartInput[], opts: { couponCode?: string; method?: 'cashfree' | 'cod' }): Promise<Pricing> {
  const ids = [...new Set(lines.map((l) => l.productId))].filter((id) => /^[a-f\d]{24}$/i.test(id));
  const [products, settings, coupon] = await Promise.all([
    Product.find({ _id: { $in: ids } }).select('name slug sku price stock isActive gstRate weightGrams images variants').lean(),
    Setting.getStore(),
    opts.couponCode ? Coupon.findOne({ code: opts.couponCode.toUpperCase() }).lean() : Promise.resolve(null),
  ]);
  const s = settings.toObject() as unknown as PricingSettings;
  return priceCart(lines, JSON.parse(JSON.stringify(products)) as PricingProduct[], s, { coupon: coupon as never, couponCode: opts.couponCode, method: opts.method });
}

// ── Stock ────────────────────────────────────────────────
type StockLine = Pick<PricedLine, 'productId' | 'variantId' | 'qty'>;
const decFilter = (l: StockLine) =>
  l.variantId
    ? { _id: l.productId, isActive: true, variants: { $elemMatch: { _id: l.variantId, stock: { $gte: l.qty } } } }
    : { _id: l.productId, isActive: true, stock: { $gte: l.qty } };
const incUpdate = (l: StockLine, sign: 1 | -1) => (l.variantId ? { $inc: { 'variants.$.stock': sign * l.qty } } : { $inc: { stock: sign * l.qty } });

/** Reserve every line atomically (conditional decrement); on any failure, undo the ones already taken. */
async function reserveStock(lines: StockLine[]) {
  const done: StockLine[] = [];
  for (const l of lines) {
    const r = await Product.updateOne(decFilter(l), incUpdate(l, -1));
    if (r.modifiedCount !== 1) {
      await returnStock(done);
      return false;
    }
    done.push(l);
  }
  return true;
}

async function returnStock(lines: StockLine[]) {
  await Promise.all(
    lines.map((l) =>
      Product.updateOne(l.variantId ? { _id: l.productId, 'variants._id': l.variantId } : { _id: l.productId }, incUpdate(l, 1))
    )
  );
}

/** Idempotent: only the first caller flips inventoryCommitted and returns the stock. */
export async function releaseOrderStock(orderId: string) {
  const o = await Order.findOneAndUpdate({ _id: orderId, inventoryCommitted: true }, { inventoryCommitted: false, stockReleased: true }, { returnDocument: 'before' }).lean();
  if (!o) return false;
  await returnStock(o.items.map((i) => ({ productId: String(i.product), variantId: i.variantId ? String(i.variantId) : undefined, qty: i.qty ?? 0 })));
  revalidateTag('store:products', { expire: 0 });
  return true;
}

// ── Place order ───────────────────────────────────────────
export interface CheckoutInput {
  lines: CartInput[];
  couponCode?: string;
  method: 'cashfree' | 'cod';
  customer: { name: string; email: string; phone: string; acceptsMarketing?: boolean };
  address: { line1: string; line2?: string; landmark?: string; city: string; state: string; pincode: string };
  note?: string;
}

export async function placeOrder(input: CheckoutInput) {
  const pricing = await quote(input.lines, { couponCode: input.couponCode, method: input.method });
  if (!pricing.lines.length) throw new ApiError(409, 'Your bag is empty or its items are no longer available', 'EMPTY_CART', { pricing });
  if (pricing.issues.length) throw new ApiError(409, 'Some items changed — please review your bag', 'CART_CHANGED', { pricing });
  if (input.couponCode && pricing.couponError) throw new ApiError(409, pricing.couponError, 'COUPON_INVALID', { pricing });
  if (input.method === 'cod' && !pricing.codAllowed) throw new ApiError(409, pricing.codReason ?? 'Cash on delivery is not available for this order', 'COD_UNAVAILABLE', { pricing });
  if (input.method === 'cashfree' && !cashfreeConfigured()) throw new ApiError(503, 'Online payment is temporarily unavailable — please choose cash on delivery', 'PAYMENTS_OFFLINE');

  if (!(await reserveStock(pricing.lines))) throw new ApiError(409, 'Someone just bought the last one — please review your bag', 'STOCK_RACE', { pricing: await quote(input.lines, { couponCode: input.couponCode, method: input.method }) });

  // Claim the coupon atomically so a limited code can't be over-used by parallel checkouts
  if (pricing.couponCode) {
    const claimed = await Coupon.updateOne(
      { code: pricing.couponCode, isActive: true, $or: [{ usageLimit: null }, { usageLimit: { $exists: false } }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }] },
      { $inc: { usedCount: 1 } }
    );
    if (claimed.modifiedCount !== 1) {
      await returnStock(pricing.lines);
      throw new ApiError(409, 'This code has just been fully used', 'COUPON_INVALID');
    }
  }

  const email = input.customer.email.toLowerCase();
  const addr = { ...input.address, name: input.customer.name, phone: input.customer.phone, country: 'IN' };
  let order;
  try {
    const customer = await Customer.findOneAndUpdate(
      { email },
      {
        $set: { name: input.customer.name, phone: input.customer.phone, lastOrderAt: new Date(), ...(input.customer.acceptsMarketing && { acceptsMarketing: true }) },
        $inc: { ordersCount: 1 },
        $setOnInsert: { email },
      },
      { upsert: true, returnDocument: 'after' }
    );
    // remember the address once (same line1 + pincode = same address)
    await Customer.updateOne({ _id: customer._id, addresses: { $not: { $elemMatch: { line1: addr.line1, pincode: addr.pincode } } } }, { $push: { addresses: { $each: [addr], $slice: -5 } } });

    const orderNumber = await nextOrderNumber();
    order = await Order.create({
      orderNumber,
      customer: customer._id,
      email,
      phone: input.customer.phone,
      accessKey: crypto.randomBytes(18).toString('base64url'),
      items: pricing.lines.map((l) => ({ product: l.productId, variantId: l.variantId, name: l.name, variantName: l.variantName, sku: l.sku, image: l.image, price: l.price, qty: l.qty, lineTotal: l.lineTotal })),
      shippingAddress: addr,
      subtotal: pricing.subtotal,
      discount: { code: pricing.couponCode, amount: pricing.discount },
      shippingFee: pricing.shippingFee,
      codFee: pricing.codFee,
      tax: { amount: pricing.tax, included: true },
      total: pricing.total,
      payment: { method: input.method, status: 'Pending', ...(input.method === 'cashfree' && { cfOrderId: cfOrderIdFor(orderNumber) }) },
      status: 'Pending',
      inventoryCommitted: true,
      customerNote: input.note,
      history: [{ status: 'Pending', note: input.method === 'cod' ? 'Placed — cash on delivery' : 'Placed — awaiting online payment', by: 'Customer' }],
    });
  } catch (e) {
    await returnStock(pricing.lines);
    if (pricing.couponCode) await Coupon.updateOne({ code: pricing.couponCode, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
    throw e;
  }
  revalidateTag('store:products', { expire: 0 });
  const accessKey = order.accessKey as string;

  if (input.method === 'cod') {
    await sendOrderEmail('placed', order._id.toString());
    return { orderNumber: order.orderNumber, accessKey, method: 'cod' as const };
  }

  try {
    const cfo = await createCfOrder({
      orderId: cfOrderIdFor(order.orderNumber),
      amount: order.total,
      customerId: String(order.customer),
      name: input.customer.name,
      email,
      phone: input.customer.phone,
      returnUrl: `${SITE()}/checkout/success?order=${order.orderNumber}&key=${accessKey}`,
      notifyUrl: `${SITE()}/api/webhooks/cashfree`,
    });
    await Order.updateOne({ _id: order._id }, { 'payment.sessionId': cfo.payment_session_id });
    return { orderNumber: order.orderNumber, accessKey, method: 'cashfree' as const, paymentSessionId: cfo.payment_session_id, mode: process.env.CASHFREE_ENV === 'production' ? 'production' : 'sandbox' };
  } catch (e) {
    console.error('[checkout] cashfree create failed', e);
    await cancelUnpaid(order._id.toString(), 'Payment could not be started');
    throw new ApiError(502, 'We could not start the payment. You have not been charged — please try again or choose cash on delivery.', 'PAYMENT_START_FAILED');
  }
}

// ── Payment state ─────────────────────────────────────────
/** Idempotent transition to Paid (webhook + return page + sweeper may all call this). */
export async function markPaid(orderId: string, payment: { cfPaymentId: string; amount: number; at?: string }) {
  const o = await Order.findById(orderId).select('total payment status');
  if (!o) return false;
  if (Math.abs(payment.amount - o.total) > 0.5) {
    console.error('[payment] amount mismatch', { orderId, expected: o.total, got: payment.amount });
    await Order.updateOne({ _id: orderId }, { $push: { history: { status: o.status, note: `⚠ Payment amount ₹${payment.amount} does not match order total ₹${o.total} — check in Cashfree`, by: 'System' } } });
    return false;
  }
  const res = await Order.updateOne(
    { _id: orderId, 'payment.status': { $ne: 'Paid' } },
    {
      $set: { 'payment.status': 'Paid', 'payment.cfPaymentId': payment.cfPaymentId, 'payment.paidAt': payment.at ? new Date(payment.at) : new Date(), ...(o.status === 'Pending' && { status: 'Confirmed' }) },
      $push: { history: { status: o.status === 'Pending' ? 'Confirmed' : o.status, note: `Paid online (Cashfree ${payment.cfPaymentId})`, by: 'System' } },
    }
  );
  if (res.modifiedCount !== 1) return false;
  const full = await Order.findById(orderId).select('customer total stockReleased items').lean();
  if (full) await Customer.updateOne({ _id: full.customer }, { $inc: { totalSpent: full.total } });
  // Paid after the stock had already been released (very late payment): take the stock again if we can.
  if (full?.stockReleased) {
    const ok = await reserveStock(full.items.map((i) => ({ productId: String(i.product), variantId: i.variantId ? String(i.variantId) : undefined, qty: i.qty ?? 0 })));
    await Order.updateOne({ _id: orderId }, { inventoryCommitted: ok, stockReleased: !ok, $push: { history: { status: 'Confirmed', note: ok ? 'Late payment — stock reserved again' : '⚠ Late payment but item is out of stock — contact customer or refund', by: 'System' } } });
  }
  await sendOrderEmail('placed', orderId);
  return true;
}

export async function cancelUnpaid(orderId: string, reason: string) {
  const res = await Order.findOneAndUpdate(
    { _id: orderId, 'payment.status': { $ne: 'Paid' }, status: 'Pending' },
    { $set: { status: 'Cancelled', 'payment.status': 'Failed' }, $push: { history: { status: 'Cancelled', note: reason, by: 'System' } } },
    { returnDocument: 'after' }
  ).lean();
  if (!res) return false;
  await releaseOrderStock(orderId);
  if (res.discount?.code) await Coupon.updateOne({ code: res.discount.code, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
  return true;
}

/** Ask Cashfree (never trust the browser or webhook body alone) and apply the result. */
export async function syncCashfree(orderId: string, opts: { expireIfStale?: boolean } = {}) {
  const o = await Order.findById(orderId).select('payment status createdAt').lean();
  if (!o || o.payment?.method !== 'cashfree' || !o.payment.cfOrderId) return o?.payment?.status ?? null;
  if (o.payment.status === 'Paid') return 'Paid';
  const cfo = await getCfOrder(o.payment.cfOrderId);
  if (cfo.order_status === 'PAID') {
    const pays = await getCfPayments(o.payment.cfOrderId);
    const ok = pays.find((p) => p.payment_status === 'SUCCESS');
    if (ok) await markPaid(orderId, { cfPaymentId: String(ok.cf_payment_id), amount: ok.payment_amount, at: ok.payment_time });
    return 'Paid';
  }
  if (cfo.order_status === 'EXPIRED' || cfo.order_status === 'TERMINATED') {
    await cancelUnpaid(orderId, 'Payment not completed — order expired');
    return 'Failed';
  }
  if (opts.expireIfStale && Date.now() - new Date(o.createdAt).getTime() > 45 * 60_000) {
    await cancelUnpaid(orderId, 'Payment not completed within 45 minutes');
    return 'Failed';
  }
  return 'Pending';
}
