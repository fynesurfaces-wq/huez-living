import { z } from 'zod';
import { ApiError, body, ok, route } from '@/lib/api';
import { limitByIp } from '@/lib/security';
import { indianMobile } from '@/lib/commerce/checkout-schema';
import { Order } from '@/models';

export const dynamic = 'force-dynamic';

const schema = z.object({ orderNumber: z.coerce.number().int().min(1000).max(999_999_999), contact: z.string().trim().min(5).max(254) });

/** Track by order number + the email OR phone used at checkout (both must match — no order enumeration). */
export const POST = route(async (req) => {
  const { orderNumber, contact } = await body(req, schema);
  const isEmail = contact.includes('@');
  const phone = isEmail ? null : indianMobile.safeParse(contact);
  const o = await Order.findOne({ orderNumber, ...(isEmail ? { email: contact.toLowerCase() } : { phone: phone?.success ? phone.data : '__none__' }) })
    .select('orderNumber status payment.method payment.status shipment.courier shipment.awb shipment.trackingUrl shipment.status shipment.eta items.name items.qty total createdAt history.status history.at')
    .lean();
  if (!o) throw new ApiError(404, "We couldn't find an order with those details", 'NOT_FOUND');
  return ok({
    orderNumber: o.orderNumber, status: o.status, total: o.total, placedAt: o.createdAt,
    payment: { method: o.payment?.method, status: o.payment?.status },
    shipment: o.shipment ? { courier: o.shipment.courier, awb: o.shipment.awb, trackingUrl: o.shipment.trackingUrl, status: o.shipment.status, eta: o.shipment.eta } : null,
    items: o.items.map((i) => ({ name: i.name, qty: i.qty })),
    timeline: o.history.map((h) => ({ status: h.status, at: h.at })),
  });
}, { before: (req) => limitByIp(req, 'track', 15, 10 * 60_000) });
