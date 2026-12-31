import { z } from 'zod';
import { ApiError, body, ok, requireStaff, route } from '@/lib/api';
import { P } from '@/lib/permissions';
import { audit } from '@/lib/security';
import { refundCf } from '@/lib/commerce/cashfree';
import { sendOrderEmail } from '@/lib/email';
import { Order } from '@/models';

export const dynamic = 'force-dynamic';
const schema = z.object({ amount: z.coerce.number().positive(), reason: z.string().trim().min(3).max(100) });

/** Refund a paid online order through Cashfree (full or partial). Super Admin / Admin only. */
export const POST = route<{ id: string }>(async (req, { params }) => {
  const staff = await requireStaff(P.ORDERS_UPDATE);
  if (staff.role === 'editor') throw new ApiError(403, 'Only admins can issue refunds', 'FORBIDDEN');
  const { amount, reason } = await body(req, schema);
  const o = await Order.findById(params.id);
  if (!o) throw new ApiError(404, 'Order not found', 'NOT_FOUND');
  if (o.payment?.method !== 'cashfree' || o.payment.status !== 'Paid' || !o.payment.cfOrderId) throw new ApiError(409, 'Only paid online orders can be refunded here', 'NOT_REFUNDABLE');
  const already = o.payment.refundedAmount ?? 0;
  if (amount + already > o.total + 0.01) throw new ApiError(422, `You can refund at most ₹${(o.total - already).toFixed(2)}`, 'TOO_MUCH');
  const refundId = `RF${o.orderNumber}-${Date.now().toString(36)}`;
  const r = await refundCf(o.payment.cfOrderId, amount, refundId, reason);
  const total = already + amount;
  o.set('payment.refundId', r.refund_id ?? refundId);
  o.set('payment.refundStatus', r.refund_status);
  o.set('payment.refundedAmount', total);
  if (total >= o.total - 0.01) o.set('payment.status', 'Refunded');
  o.history.push({ status: o.status, note: `Refund ₹${amount} initiated — ${reason}`, by: staff.name, at: new Date() });
  await o.save();
  await sendOrderEmail('refunded', String(o._id));
  await audit(req, 'orders.refund', { actor: staff.name, actorId: staff.id, target: String(o.orderNumber), meta: { amount } });
  return ok(o);
});
