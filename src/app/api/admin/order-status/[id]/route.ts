import { z } from 'zod';
import { ApiError, body, ok, requireStaff, route } from '@/lib/api';
import { P } from '@/lib/permissions';
import { audit } from '@/lib/security';
import { Customer, Order } from '@/models';
import { releaseOrderStock } from '@/lib/commerce/orders';
import { sendOrderEmail } from '@/lib/email';

export const dynamic = 'force-dynamic';

/** Allowed manual transitions (Shiprocket webhooks drive these automatically from Phase 4). */
const NEXT: Record<string, string[]> = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Packed', 'Cancelled'],
  Packed: ['Shipped', 'Cancelled'],
  Shipped: ['Out for delivery', 'Delivered', 'Returned'],
  'Out for delivery': ['Delivered', 'Returned'],
  Delivered: ['Returned'],
  Cancelled: [],
  Returned: [],
};

const schema = z.object({
  status: z.enum(['Pending', 'Confirmed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered', 'Cancelled', 'Returned']),
  note: z.string().max(500).optional(),
  shipment: z.object({ courier: z.string().max(60).optional(), awb: z.string().max(60).optional(), trackingUrl: z.string().url().optional() }).optional(),
});

export const PATCH = route<{ id: string }>(async (req, { params }) => {
  const staff = await requireStaff(P.ORDERS_UPDATE);
  const { status, note, shipment } = await body(req, schema);
  const order = await Order.findById(params.id);
  if (!order) throw new ApiError(404, 'Order not found', 'NOT_FOUND');
  const allowed = NEXT[order.status] ?? [];
  if (!allowed.includes(status)) throw new ApiError(409, `Can't move an order from ${order.status} to ${status}`, 'INVALID_TRANSITION', { allowed });
  if (status === 'Shipped' && order.payment?.method === 'cashfree' && order.payment.status !== 'Paid') {
    throw new ApiError(409, 'Prepaid orders can ship only after payment is confirmed', 'UNPAID');
  }

  const releaseStock = status === 'Cancelled' || (status === 'Returned' && order.status !== 'Delivered');
  const codCollected = status === 'Delivered' && order.payment?.method === 'cod' && order.payment.status === 'Pending';
  if (codCollected) {
    order.payment!.status = 'Paid'; // cash collected
    order.payment!.paidAt = new Date();
  }
  if (shipment) order.set('shipment', { ...(order.shipment ?? {}), ...shipment, provider: order.shipment?.provider || 'manual' });
  order.status = status;
  order.history.push({ status, note, by: staff.name, at: new Date() });
  await order.save();
  if (releaseStock) await releaseOrderStock(String(order._id));
  if (codCollected) await Customer.updateOne({ _id: order.customer }, { $inc: { totalSpent: order.total } });
  const mail = status === 'Cancelled' ? 'cancelled' : status === 'Delivered' ? 'delivered' : status === 'Shipped' ? 'shipped' : null;
  if (mail) await sendOrderEmail(mail, String(order._id));
  await audit(req, 'orders.status', { actor: staff.name, actorId: staff.id, target: String(order.orderNumber), meta: { status } });
  return ok(order);
});
