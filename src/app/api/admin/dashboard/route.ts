import { ok, requireStaff, route } from '@/lib/api';
import { can, P } from '@/lib/permissions';
import { Lead, Order, Product, Review } from '@/models';

export const dynamic = 'force-dynamic';

const TZ = 'Asia/Kolkata';
const lowStock = { $expr: { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$lowStockThreshold'] }] } };

/** GET /api/admin/dashboard?days=30 — permission-aware stats for the Home screen. */
export const GET = route(async (req) => {
  const staff = await requireStaff(P.DASHBOARD);
  const days = Math.min(365, Math.max(1, Number(req.nextUrl.searchParams.get('days')) || 30));
  const to = new Date();
  const from = new Date(to.getTime() - days * 86400000);
  const prevFrom = new Date(from.getTime() - days * 86400000);

  const [totalProducts, activeProducts, outOfStock, lowStockCount, lowStockList, pendingReviews] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ isActive: true }),
    Product.countDocuments({ stock: 0 }),
    Product.countDocuments(lowStock),
    Product.find(lowStock).sort({ stock: 1 }).limit(8).select('name sku stock images').lean(),
    Review.countDocuments({ status: 'pending' }),
  ]);

  const data: Record<string, unknown> = { range: { from, to, days }, catalog: { totalProducts, activeProducts, outOfStock, lowStockCount, lowStockList, pendingReviews } };

  if (can(staff.role, P.ORDERS_READ)) {
    const paidOrCod = { $or: [{ 'payment.status': 'Paid' as const }, { 'payment.method': 'cod' as const, status: { $nin: ['Cancelled' as const, 'Returned' as const] } }] };
    const totals = async (a: Date, b: Date) => {
      const [r] = await Order.aggregate([
        { $match: { createdAt: { $gte: a, $lte: b } } },
        { $group: { _id: null, orders: { $sum: 1 }, revenue: { $sum: { $cond: [{ $eq: ['$payment.status', 'Paid'] }, '$total', 0] } } } },
      ]);
      return { orders: r?.orders ?? 0, revenue: r?.revenue ?? 0 };
    };
    const [cur, prev, byDay, byStatus, toFulfil, recent] = await Promise.all([
      totals(from, to),
      totals(prevFrom, from),
      Order.aggregate([
        { $match: { createdAt: { $gte: from, $lte: to } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } }, orders: { $sum: 1 }, revenue: { $sum: { $cond: [{ $eq: ['$payment.status', 'Paid'] }, '$total', 0] } } } },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([{ $match: { createdAt: { $gte: from, $lte: to } } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Order.countDocuments({ status: { $in: ['Pending', 'Confirmed', 'Packed'] }, ...paidOrCod }),
      Order.find().sort({ createdAt: -1 }).limit(6).select('orderNumber shippingAddress.name total status payment.status payment.method createdAt').lean(),
    ]);
    const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 1000) / 10 : a ? 100 : 0);
    Object.assign(data, {
      sales: { ...cur, aov: cur.orders ? Math.round(cur.revenue / cur.orders) : 0, revenueChange: pct(cur.revenue, prev.revenue), ordersChange: pct(cur.orders, prev.orders), toFulfil },
      byDay,
      byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
      recentOrders: recent,
    });
  }
  if (can(staff.role, P.LEADS_READ)) data.newLeads = await Lead.countDocuments({ status: 'new' });
  return ok(data);
});
