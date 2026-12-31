import crypto from 'node:crypto';

/**
 * Cashfree Payment Gateway (PG v3 REST, no SDK). Secrets stay on the server;
 * the browser only ever receives the short-lived payment_session_id.
 */
const API_VERSION = '2025-01-01';
export const cfMode = () => (process.env.CASHFREE_ENV === 'production' ? 'production' : 'sandbox');
const base = () => (cfMode() === 'production' ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg');
export const cashfreeConfigured = () => !!(process.env.CASHFREE_APP_ID && process.env.CASHFREE_SECRET_KEY);

async function cf<T>(path: string, init: { method?: string; body?: unknown; idempotencyKey?: string } = {}): Promise<T> {
  if (!cashfreeConfigured()) throw new Error('Cashfree keys are not configured');
  const res = await fetch(`${base()}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      'x-client-id': process.env.CASHFREE_APP_ID!,
      'x-client-secret': process.env.CASHFREE_SECRET_KEY!,
      'x-api-version': API_VERSION,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init.idempotencyKey && { 'x-idempotency-key': init.idempotencyKey }),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`Cashfree ${res.status}: ${json?.message ?? 'request failed'}`) as Error & { status?: number; code?: string };
    err.status = res.status;
    err.code = json?.code;
    throw err;
  }
  return json as T;
}

export interface CfOrder { cf_order_id: string; order_id: string; order_status: 'ACTIVE' | 'PAID' | 'EXPIRED' | 'TERMINATED' | 'TERMINATION_REQUESTED'; order_amount: number; payment_session_id?: string }
export interface CfPayment { cf_payment_id: string | number; payment_status: 'SUCCESS' | 'NOT_ATTEMPTED' | 'FAILED' | 'USER_DROPPED' | 'VOID' | 'CANCELLED' | 'PENDING'; payment_amount: number; payment_time?: string }

export function createCfOrder(o: { orderId: string; amount: number; customerId: string; name: string; email: string; phone: string; returnUrl: string; notifyUrl: string }) {
  return cf<CfOrder>('/orders', {
    method: 'POST',
    idempotencyKey: o.orderId,
    body: {
      order_id: o.orderId,
      order_amount: Number(o.amount.toFixed(2)),
      order_currency: 'INR',
      customer_details: { customer_id: o.customerId, customer_name: o.name.slice(0, 100), customer_email: o.email, customer_phone: o.phone },
      order_meta: { return_url: o.returnUrl, notify_url: o.notifyUrl },
      order_expiry_time: new Date(Date.now() + 40 * 60_000).toISOString(),
      order_note: 'Huez Living order',
    },
  });
}

export const getCfOrder = (orderId: string) => cf<CfOrder>(`/orders/${encodeURIComponent(orderId)}`);
export const getCfPayments = (orderId: string) => cf<CfPayment[]>(`/orders/${encodeURIComponent(orderId)}/payments`);

export function refundCf(orderId: string, amount: number, refundId: string, note: string) {
  return cf<{ refund_id: string; refund_status: string; refund_amount: number }>(`/orders/${encodeURIComponent(orderId)}/refunds`, {
    method: 'POST',
    idempotencyKey: refundId,
    body: { refund_amount: Number(amount.toFixed(2)), refund_id: refundId, refund_note: note.slice(0, 100) },
  });
}

/**
 * Webhook authenticity: base64(HMAC-SHA256(secret, timestamp + rawBody)),
 * compared in constant time. Old timestamps are refused (replay protection).
 */
export function verifyCfSignature(rawBody: string, timestamp: string | null, signature: string | null, secret = process.env.CASHFREE_SECRET_KEY, maxAgeMs = 10 * 60_000, now = Date.now()) {
  if (!secret || !timestamp || !signature) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(now - ts) > maxAgeMs) return false;
  const expected = crypto.createHmac('sha256', secret).update(timestamp + rawBody).digest('base64');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
