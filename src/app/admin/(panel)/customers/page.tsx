'use client';

import { useState } from 'react';
import { Users } from 'lucide-react';
import { useList, useOne } from '@/lib/admin-client';
import { formatDate, formatINR, initials } from '@/lib/utils';
import { DataTable, type Column } from '@/components/admin/data-table/DataTable';
import { useTable } from '@/components/admin/useTable';
import { PageHeader, Spinner } from '@/components/admin/ui/misc';
import { Select } from '@/components/admin/ui/Form';
import { Drawer } from '@/components/admin/ui/Overlay';
import { Badge, OrderStatusBadge, type OrderStatus } from '@/components/admin/ui/Badge';

interface Customer { _id: string; name: string; email: string; phone?: string; ordersCount: number; totalSpent: number; lastOrderAt?: string; acceptsMarketing: boolean; createdAt: string; addresses?: { name?: string; line1?: string; phone?: string; city: string; state: string; pincode: string }[] }

export default function CustomersPage() {
  const t = useTable({ marketing: '', repeat: '' }, { sort: '-lastOrderAt' });
  const { data, isLoading, isFetching } = useList<Customer>('customers', t.params);
  const [openId, setOpenId] = useState<string | null>(null);

  const columns: Column<Customer>[] = [
    { id: 'name', header: 'Customer', sortKey: 'name', hideable: false, cell: (r) => <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-sand text-xs font-semibold text-ink-soft">{initials(r.name)}</span><div><p className="font-medium">{r.name}</p><p className="text-xs text-muted-foreground">{r.email}</p></div></div> },
    { id: 'location', header: 'Location', cell: (r) => <span className="text-ink-soft">{r.addresses?.[0] ? `${r.addresses[0].city}, ${r.addresses[0].state}` : '—'}</span> },
    { id: 'orders', header: 'Orders', sortKey: 'ordersCount', className: 'tabular-nums', cell: (r) => r.ordersCount },
    { id: 'spent', header: 'Spent', sortKey: 'totalSpent', className: 'tabular-nums', cell: (r) => formatINR(r.totalSpent) },
    { id: 'last', header: 'Last order', sortKey: 'lastOrderAt', cell: (r) => <span className="text-ink-soft">{formatDate(r.lastOrderAt)}</span> },
    { id: 'mkt', header: 'Marketing', cell: (r) => (r.acceptsMarketing ? <Badge tone="green">Subscribed</Badge> : <span className="text-muted-foreground">—</span>) },
  ];

  return (
    <>
      <PageHeader title="Customers" description="Created automatically at checkout." />
      <DataTable
        columns={columns} data={data?.data} pagination={data?.pagination} rowKey={(r) => r._id} state={t.state} onStateChange={t.onStateChange} isLoading={isLoading} isFetching={isFetching}
        searchPlaceholder="Search name, email or phone…" onRowClick={(r) => setOpenId(r._id)} storageKey="customers"
        toolbar={
          <>
            <Select value={t.filters.repeat} onChange={(e) => t.setFilter('repeat', e.target.value)} containerClassName="w-40" aria-label="Segment"><option value="">All customers</option><option value="true">Repeat buyers</option></Select>
            <Select value={t.filters.marketing} onChange={(e) => t.setFilter('marketing', e.target.value)} containerClassName="w-40" aria-label="Marketing"><option value="">Any consent</option><option value="true">Subscribed</option><option value="false">Not subscribed</option></Select>
          </>
        }
        empty={{ icon: <Users className="h-5 w-5" />, title: 'No customers yet', description: 'Customers are added when they place their first order.' }}
      />
      <CustomerDrawer id={openId} onClose={() => setOpenId(null)} />
    </>
  );
}

function CustomerDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data: c } = useOne<Customer>('customers', id);
  const { data: orders } = useList<{ _id: string; orderNumber: number; total: number; status: OrderStatus; createdAt: string }>('orders', { q: c?.email, limit: 10, sort: '-createdAt' });
  return (
    <Drawer open={!!id} onClose={onClose} title={c?.name ?? 'Customer'} description={c?.email}>
      {!c ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <div className="space-y-6 text-sm">
          <div className="grid grid-cols-3 gap-3">
            {[['Orders', c.ordersCount], ['Total spent', formatINR(c.totalSpent)], ['Customer since', formatDate(c.createdAt)]].map(([k, v]) => (
              <div key={k as string} className="rounded-xl border border-border p-3"><p className="text-xs text-muted-foreground">{k}</p><p className="mt-1 font-semibold">{v}</p></div>
            ))}
          </div>
          <section><h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Contact</h3><p>{c.phone ?? '—'}<br />{c.email}</p></section>
          {!!c.addresses?.length && (
            <section><h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Addresses</h3>
              <ul className="space-y-2">{c.addresses.map((a, i) => <li key={i} className="rounded-xl border border-border p-3 text-ink-soft">{a.name}<br />{a.line1}, {a.city}, {a.state} {a.pincode}</li>)}</ul>
            </section>
          )}
          <section><h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recent orders</h3>
            <ul className="divide-y divide-border rounded-xl border border-border">
              {orders?.data.map((o) => <li key={o._id} className="flex items-center justify-between p-3"><span className="font-medium">#{o.orderNumber}</span><span className="text-muted-foreground">{formatDate(o.createdAt)}</span><OrderStatusBadge status={o.status} /><span className="tabular-nums">{formatINR(o.total)}</span></li>)}
              {!orders?.data.length && <li className="p-3 text-muted-foreground">No orders</li>}
            </ul>
          </section>
        </div>
      )}
    </Drawer>
  );
}
