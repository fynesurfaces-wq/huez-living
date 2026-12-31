'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Inbox, IndianRupee, Package, ShoppingBag, Star, Truck } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, useMe } from '@/lib/admin-client';
import { formatDate, formatINR, formatINRCompact, formatNumber } from '@/lib/utils';
import { Card, CardHeader, EmptyState, PageHeader, Thumb } from '@/components/admin/ui/misc';
import { StatCard } from '@/components/admin/ui/StatCard';
import { Select } from '@/components/admin/ui/Form';
import { OrderStatusBadge, PaymentStatusBadge, type OrderStatus, type PaymentStatus } from '@/components/admin/ui/Badge';

interface Dash {
  catalog: { totalProducts: number; activeProducts: number; outOfStock: number; lowStockCount: number; pendingReviews: number; lowStockList: { _id: string; name: string; sku: string; stock: number; images?: { url: string }[] }[] };
  sales?: { orders: number; revenue: number; aov: number; revenueChange: number; ordersChange: number; toFulfil: number };
  byDay?: { _id: string; orders: number; revenue: number }[];
  recentOrders?: { _id: string; orderNumber: number; shippingAddress?: { name?: string }; total: number; status: OrderStatus; payment: { status: PaymentStatus; method: string }; createdAt: string }[];
  newLeads?: number;
}

export default function DashboardPage() {
  const [days, setDays] = useState('30');
  const { data: me } = useMe();
  const { data, isLoading } = useQuery({ queryKey: ['dashboard', days], queryFn: () => api<{ data: Dash }>(`/dashboard?days=${days}`).then((r) => r.data) });
  const s = data?.sales;

  return (
    <>
      <PageHeader
        title={`Good ${greeting()}, ${me?.user.name.split(' ')[0] ?? ''}`}
        description="Here's how Huez Living is doing."
        actions={
          <Select value={days} onChange={(e) => setDays(e.target.value)} containerClassName="w-40" aria-label="Date range">
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last 12 months</option>
          </Select>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {s ? (
          <>
            <StatCard label="Paid revenue" value={formatINR(s.revenue)} icon={<IndianRupee className="h-4 w-4" />} change={s.revenueChange} hint="vs previous period" loading={isLoading} />
            <StatCard label="Orders" value={formatNumber(s.orders)} icon={<ShoppingBag className="h-4 w-4" />} change={s.ordersChange} hint={`AOV ${formatINR(s.aov)}`} loading={isLoading} />
            <StatCard label="To fulfil" value={formatNumber(s.toFulfil)} icon={<Truck className="h-4 w-4" />} accent="orange" hint="Paid / COD, not yet shipped" loading={isLoading} />
          </>
        ) : null}
        <StatCard label="Products" value={`${formatNumber(data?.catalog.activeProducts)} / ${formatNumber(data?.catalog.totalProducts)}`} icon={<Package className="h-4 w-4" />} hint="active / total" loading={isLoading} />
        {!s && <StatCard label="Out of stock" value={formatNumber(data?.catalog.outOfStock)} icon={<AlertTriangle className="h-4 w-4" />} accent="orange" loading={isLoading} />}
        {!s && <StatCard label="Reviews to moderate" value={formatNumber(data?.catalog.pendingReviews)} icon={<Star className="h-4 w-4" />} loading={isLoading} />}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        {data?.byDay && (
          <Card className="xl:col-span-2">
            <CardHeader title="Revenue" description="Paid orders per day (IST)" />
            <div className="h-72 px-2 py-4">
              {data.byDay.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.byDay} margin={{ left: 8, right: 16, top: 8 }}>
                    <defs>
                      <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#A8834A" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#A8834A" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#EFE7DA" vertical={false} />
                    <XAxis dataKey="_id" tickFormatter={(d) => formatDate(d).replace(/ \d{4}$/, '')} tick={{ fontSize: 11, fill: '#6B655B' }} axisLine={false} tickLine={false} minTickGap={24} />
                    <YAxis tickFormatter={(v) => formatINRCompact(v)} tick={{ fontSize: 11, fill: '#6B655B' }} axisLine={false} tickLine={false} width={64} />
                    <Tooltip formatter={(v, k) => (k === 'revenue' && typeof v === 'number' ? [formatINR(v), 'Revenue'] : [v ?? '', k === 'revenue' ? 'Revenue' : 'Orders'])} labelFormatter={(l) => (typeof l === 'string' || typeof l === 'number' ? formatDate(String(l)) : '')} contentStyle={{ borderRadius: 10, border: '1px solid #E6DFD3', fontSize: 12 }} />
                    <Area type="monotone" dataKey="revenue" stroke="#8C6A34" strokeWidth={2} fill="url(#rev)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState icon={<IndianRupee className="h-5 w-5" />} title="No sales in this period yet" description="Paid orders will chart here." />
              )}
            </div>
          </Card>
        )}

        <Card className={data?.byDay ? '' : 'xl:col-span-3'}>
          <CardHeader title="Needs attention" />
          <ul className="divide-y divide-border text-sm">
            <Attention href="/admin/products?stock=low" label="Low-stock products" count={data?.catalog.lowStockCount} />
            <Attention href="/admin/products?stock=out" label="Out of stock" count={data?.catalog.outOfStock} />
            <Attention href="/admin/reviews" label="Reviews awaiting approval" count={data?.catalog.pendingReviews} />
            {data?.newLeads !== undefined && <Attention href="/admin/leads" label="New leads" count={data.newLeads} icon={<Inbox className="h-4 w-4" />} />}
          </ul>
          {!!data?.catalog.lowStockList.length && (
            <div className="border-t border-border px-5 py-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Running low</p>
              <ul className="space-y-2.5">
                {data.catalog.lowStockList.map((p) => (
                  <li key={p._id}>
                    <Link href={`/admin/products/${p._id}`} className="flex items-center gap-3 hover:text-primary">
                      <Thumb src={p.images?.[0]?.url} alt={p.name} size={32} />
                      <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                      <span className="text-xs font-semibold text-secondary">{p.stock} left</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>

      {data?.recentOrders && (
        <Card className="mt-6">
          <CardHeader title="Recent orders" action={<Link href="/admin/orders" className="text-sm font-medium text-primary hover:underline">View all</Link>} />
          {data.recentOrders.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-border">
                  {data.recentOrders.map((o) => (
                    <tr key={o._id} className="hover:bg-paper">
                      <td className="px-5 py-3 font-medium"><Link href={`/admin/orders?open=${o._id}`} className="hover:text-primary">#{o.orderNumber}</Link></td>
                      <td className="px-5 py-3 text-ink-soft">{o.shippingAddress?.name ?? '—'}</td>
                      <td className="px-5 py-3 text-muted-foreground">{formatDate(o.createdAt, true)}</td>
                      <td className="px-5 py-3"><PaymentStatusBadge status={o.payment.status} /></td>
                      <td className="px-5 py-3"><OrderStatusBadge status={o.status} /></td>
                      <td className="px-5 py-3 text-right font-medium tabular-nums">{formatINR(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={<ShoppingBag className="h-5 w-5" />} title="No orders yet" description="Orders appear here as soon as customers check out." />
          )}
        </Card>
      )}
    </>
  );
}

function Attention({ href, label, count, icon }: { href: string; label: string; count?: number; icon?: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex items-center justify-between px-5 py-3 hover:bg-paper">
        <span className="flex items-center gap-2 text-ink-soft">{icon}{label}</span>
        <span className={`min-w-[2rem] rounded-full px-2 py-0.5 text-center text-xs font-semibold ${count ? 'bg-secondary-50 text-secondary-700' : 'bg-muted text-muted-foreground'}`}>{count ?? '—'}</span>
      </Link>
    </li>
  );
}

function greeting() {
  const h = Number(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date()));
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}
