import { revalidateTag } from 'next/cache';
import { ApiError, ok, requireStaff, route } from '@/lib/api';
import { P } from '@/lib/permissions';
import { audit } from '@/lib/security';
import { createShipment, shiprocketConfigured } from '@/lib/commerce/shiprocket';
import { sendOrderEmail } from '@/lib/email';
import { Order, Product } from '@/models';

export const dynamic = 'force-dynamic';

/** Book the courier in Shiprocket for a confirmed order: creates the order, assigns AWB, requests pickup. */
export const POST = route<{ id: string }>(async (req, { params }) => {
  const staff = await requireStaff(P.ORDERS_UPDATE);
  if (!shiprocketConfigured()) throw new ApiError(503, 'Add your Shiprocket API user and pickup pincode in Vercel env settings first', 'SHIPROCKET_OFF');
  const o = await Order.findById(params.id);
  if (!o) throw new ApiError(404, 'Order not found', 'NOT_FOUND');
  if (o.shipment?.shiprocketOrderId) throw new ApiError(409, 'A shipment already exists for this order', 'ALREADY_SHIPPED');
  if (!['Confirmed', 'Packed'].includes(o.status)) throw new ApiError(409, 'Confirm the order before booking a courier', 'NOT_CONFIRMED');
  if (o.payment?.method === 'cashfree' && o.payment.status !== 'Paid') throw new ApiError(409, 'This prepaid order is not paid yet', 'UNPAID');

  const prods = await Product.find({ _id: { $in: o.items.map((i) => i.product) } }).select('weightGrams dimensionsCm hsn').lean();
  const byId = new Map(prods.map((p) => [String(p._id), p]));
  const weightKg = o.items.reduce((n, i) => n + ((byId.get(String(i.product))?.weightGrams ?? 500) * (i.qty ?? 1)) / 1000, 0);
  const dims = o.items.reduce((d, i) => {
    const x = byId.get(String(i.product))?.dimensionsCm;
    return { l: Math.max(d.l, x?.l ?? 0), w: Math.max(d.w, x?.w ?? 0), h: d.h + (x?.h ?? 0) * (i.qty ?? 1) };
  }, { l: 0, w: 0, h: 0 });
  const a = o.shippingAddress!;
  const res = await createShipment({
    orderNumber: o.orderNumber, createdAt: o.createdAt, paymentMethod: o.payment!.method as 'cod' | 'cashfree', total: o.total, subtotal: o.subtotal ?? o.total,
    discount: o.discount?.amount ?? 0, shippingFee: o.shippingFee ?? 0, email: o.email,
    address: { name: a.name ?? '', phone: a.phone ?? o.phone, line1: a.line1, line2: a.line2 ?? undefined, landmark: a.landmark ?? undefined, city: a.city, state: a.state, pincode: a.pincode },
    items: o.items.map((i) => ({ name: i.name ?? '', sku: i.sku ?? '', qty: i.qty ?? 1, price: i.price ?? 0, hsn: byId.get(String(i.product))?.hsn ?? undefined })),
    weightKg, dims: { l: Math.max(10, dims.l || 20), w: Math.max(10, dims.w || 20), h: Math.max(5, Math.min(100, dims.h || 10)) },
  });
  o.set('shipment', { ...(o.shipment ?? {}), provider: 'shiprocket', ...res });
  if (res.awb) {
    o.status = 'Shipped';
    o.history.push({ status: 'Shipped', note: `Booked with ${res.courier ?? 'courier'} · AWB ${res.awb}`, by: staff.name, at: new Date() });
  } else {
    if (o.status === 'Confirmed') o.status = 'Packed';
    o.history.push({ status: o.status, note: 'Shiprocket order created — assign courier in Shiprocket', by: staff.name, at: new Date() });
  }
  await o.save();
  if (res.awb) await sendOrderEmail('shipped', String(o._id));
  await audit(req, 'orders.shipment', { actor: staff.name, actorId: staff.id, target: String(o.orderNumber), meta: { awb: res.awb } });
  revalidateTag('store:orders', { expire: 0 });
  return ok(o);
});
