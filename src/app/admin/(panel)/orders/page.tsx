'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ExternalLink, MapPin, ShoppingBag } from 'lucide-react';
import { api, useList, useOne } from '@/lib/admin-client';
import { formatDate, formatINR } from '@/lib/utils';
import { DataTable, type Column } from '@/components/admin/data-table/DataTable';
import { useTable } from '@/components/admin/useTable';
import { PageHeader, Spinner, Tabs, Thumb } from '@/components/admin/ui/misc';
import { Button } from '@/components/admin/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/admin/ui/Form';
import { Drawer } from '@/components/admin/ui/Overlay';
import { Badge, OrderStatusBadge, PaymentStatusBadge, type OrderStatus, type PaymentStatus } from '@/components/admin/ui/Badge';

interface Row { _id: string; orderNumber: number; email: string; phone: string; shippingAddress?: { name?: string; city?: string }; total: number; status: OrderStatus; payment: { status: PaymentStatus; method: 'cashfree' | 'cod' }; createdAt: string; items?: { qty: number }[] }
interface Order extends Row {
  items: { name: string; variantName?: string; sku: string; image?: string; price: number; qty: number; lineTotal: number }[];
  shippingAddress: { name: string; phone: string; line1: string; line2?: string; landmark?: string; city: string; state: string; pincode: string };
  subtotal: number; discount?: { code?: string; amount: number }; shippingFee: number; codFee: number; tax?: { amount?: number }; customerNote?: string;
  payment: Row['payment'] & { cfOrderId?: string; cfPaymentId?: string; paidAt?: string; refundedAmount?: number; refundStatus?: string };
  shipment?: { provider?: string; shiprocketOrderId?: string; courier?: string; awb?: string; trackingUrl?: string; status?: string; eta?: string };
  history: { status: string; note?: string; by?: string; at: string }[];
}

const NEXT: Record<OrderStatus, OrderStatus[]> = {
  Pending: ['Confirmed', 'Cancelled'], Confirmed: ['Packed', 'Cancelled'], Packed: ['Shipped', 'Cancelled'],
  Shipped: ['Out for delivery', 'Delivered', 'Returned'], 'Out for delivery': ['Delivered', 'Returned'], Delivered: ['Returned'], Cancelled: [], Returned: [],
};

const TABS = [
  { value: '', label: 'All' }, { value: 'Pending', label: 'Pending' }, { value: 'Confirmed', label: 'Confirmed' }, { value: 'Packed', label: 'Packed' },
  { value: 'Shipped', label: 'Shipped' }, { value: 'Delivered', label: 'Delivered' }, { value: 'Cancelled', label: 'Cancelled' }, { value: 'Returned', label: 'Returned' },
];

function Orders() {
  const router = useRouter();
  const sp = useSearchParams();
  const t = useTable({ status: '', payment: '', method: '' });
  const { data, isLoading, isFetching } = useList<Row>('orders', t.params);
  const [openId, setOpenId] = useState<string | null>(sp.get('open'));

  const columns: Column<Row>[] = [
    { id: 'order', header: 'Order', sortKey: 'orderNumber', hideable: false, cell: (r) => <span className="font-semibold">#{r.orderNumber}</span> },
    { id: 'date', header: 'Date', sortKey: 'createdAt', cell: (r) => <span className="text-ink-soft">{formatDate(r.createdAt, true)}</span> },
    { id: 'customer', header: 'Customer', cell: (r) => <div><p>{r.shippingAddress?.name ?? '—'}</p><p className="text-xs text-muted-foreground">{r.shippingAddress?.city}</p></div> },
    { id: 'payment', header: 'Payment', cell: (r) => <div className="flex items-center gap-1.5"><PaymentStatusBadge status={r.payment.status} />{r.payment.method === 'cod' && <Badge>COD</Badge>}</div> },
    { id: 'status', header: 'Fulfilment', sortKey: 'status', cell: (r) => <OrderStatusBadge status={r.status} /> },
    { id: 'items', header: 'Items', cell: (r) => <span className="text-ink-soft">{r.items?.reduce((a, i) => a + i.qty, 0) ?? 0}</span> },
    { id: 'total', header: 'Total', sortKey: 'total', headerClassName: 'text-right', className: 'text-right font-medium tabular-nums', cell: (r) => formatINR(r.total) },
  ];

  const close = () => { setOpenId(null); if (sp.get('open')) router.replace('/admin/orders'); };

  return (
    <>
      <PageHeader title="Orders" description="Track every order from payment to doorstep." />
      <div className="mb-4 overflow-x-auto"><Tabs value={t.filters.status} onChange={(v) => t.setFilter('status', v)} tabs={TABS} /></div>
      <DataTable
        columns={columns} data={data?.data} pagination={data?.pagination} rowKey={(r) => r._id} state={t.state} onStateChange={t.onStateChange}
        isLoading={isLoading} isFetching={isFetching} storageKey="orders" searchPlaceholder="Search email, phone, name, AWB…" onRowClick={(r) => setOpenId(r._id)}
        toolbar={
          <>
            <Select value={t.filters.payment} onChange={(e) => t.setFilter('payment', e.target.value)} containerClassName="w-36" aria-label="Payment status">
              <option value="">Any payment</option><option>Paid</option><option>Pending</option><option>Failed</option><option>Refunded</option>
            </Select>
            <Select value={t.filters.method} onChange={(e) => t.setFilter('method', e.target.value)} containerClassName="w-36" aria-label="Payment method">
              <option value="">Any method</option><option value="cashfree">Online</option><option value="cod">COD</option>
            </Select>
          </>
        }
        empty={{ icon: <ShoppingBag className="h-5 w-5" />, title: 'No orders found', description: 'Orders appear here when customers check out.' }}
      />
      <OrderDrawer id={openId} onClose={close} />
    </>
  );
}

function OrderDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: o, isLoading } = useOne<Order>('orders', id);
  const [next, setNext] = useState<OrderStatus | ''>('');
  const [note, setNote] = useState('');
  const [ship, setShip] = useState({ courier: '', awb: '', trackingUrl: '' });
  useEffect(() => { setNext(''); setNote(''); setShip({ courier: o?.shipment?.courier ?? '', awb: o?.shipment?.awb ?? '', trackingUrl: o?.shipment?.trackingUrl ?? '' }); }, [o]);

  const refresh = () => { qc.invalidateQueries({ queryKey: ['orders'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); };
  const book = useMutation({ mutationFn: () => api(`/shipments/${id}`, { method: 'POST', body: {} }), onSuccess: () => { toast.success('Courier booked in Shiprocket'); refresh(); } });
  const [refund, setRefund] = useState({ open: false, amount: '', reason: '' });
  const doRefund = useMutation({ mutationFn: () => api(`/refunds/${id}`, { method: 'POST', body: { amount: Number(refund.amount), reason: refund.reason } }), onSuccess: () => { toast.success('Refund initiated with Cashfree'); setRefund({ open: false, amount: '', reason: '' }); refresh(); } });
  const update = useMutation({
    mutationFn: () => api(`/order-status/${id}`, { method: 'PATCH', body: { status: next, note: note || undefined, shipment: next === 'Shipped' ? Object.fromEntries(Object.entries(ship).filter(([, v]) => v)) : undefined } }),
    onSuccess: () => { toast.success(`Order marked ${next}`); qc.invalidateQueries({ queryKey: ['orders'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); },
  });

  const a = o?.shippingAddress;
  return (
    <Drawer open={!!id} onClose={onClose} title={o ? `Order #${o.orderNumber}` : 'Order'} description={o ? formatDate(o.createdAt, true) : undefined}>
      {isLoading || !o ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <div className="space-y-6 text-sm">
          <div className="flex flex-wrap gap-2"><OrderStatusBadge status={o.status} /><PaymentStatusBadge status={o.payment.status} /><Badge>{o.payment.method === 'cod' ? 'Cash on delivery' : 'Paid online (Cashfree)'}</Badge></div>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Items</h3>
            <ul className="divide-y divide-border rounded-xl border border-border">
              {o.items.map((i, k) => (
                <li key={k} className="flex items-center gap-3 p-3">
                  <Thumb src={i.image} alt={i.name} />
                  <div className="min-w-0 flex-1"><p className="truncate font-medium">{i.name}</p><p className="text-xs text-muted-foreground">{i.variantName ? `${i.variantName} · ` : ''}{i.sku} · {formatINR(i.price)} × {i.qty}</p></div>
                  <span className="font-medium tabular-nums">{formatINR(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 px-1">
              <Row label="Subtotal" value={formatINR(o.subtotal)} />
              {!!o.discount?.amount && <Row label={`Discount${o.discount.code ? ` (${o.discount.code})` : ''}`} value={`− ${formatINR(o.discount.amount)}`} />}
              <Row label="Shipping" value={o.shippingFee ? formatINR(o.shippingFee) : 'Free'} />
              {o.codFee > 0 && <Row label="COD fee" value={formatINR(o.codFee)} />}
              {!!o.tax?.amount && <Row label="GST included" value={formatINR(o.tax.amount)} muted />}
              <div className="flex justify-between border-t border-border pt-2 text-base font-semibold"><span>Total</span><span>{formatINR(o.total)}</span></div>
            </dl>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border p-4">
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground"><MapPin className="h-3.5 w-3.5" />Ship to</h3>
              <p className="font-medium">{a?.name}</p>
              <p className="text-ink-soft">{a?.line1}{a?.line2 ? `, ${a.line2}` : ''}{a?.landmark ? ` (near ${a.landmark})` : ''}<br />{a?.city}, {a?.state} {a?.pincode}</p>
              <p className="mt-2 text-ink-soft">{a?.phone}<br />{o.email}</p>
            </div>
            <div className="rounded-xl border border-border p-4">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Payment & shipping</h3>
              {o.payment.cfOrderId && <p className="text-ink-soft">Cashfree order: <span className="font-mono text-xs">{o.payment.cfOrderId}</span></p>}
              {o.payment.paidAt && <p className="text-ink-soft">Paid {formatDate(o.payment.paidAt, true)}</p>}
              {o.shipment?.awb ? (
                <p className="mt-2 text-ink-soft">{o.shipment.courier} · AWB <span className="font-mono text-xs">{o.shipment.awb}</span>
                  {o.shipment.trackingUrl && <a href={o.shipment.trackingUrl} target="_blank" rel="noreferrer" className="ml-1 inline-flex items-center gap-0.5 text-primary hover:underline">Track <ExternalLink className="h-3 w-3" /></a>}
                </p>
              ) : <p className="mt-2 text-muted-foreground">Not shipped yet</p>}
            </div>
          </section>

          {o.customerNote && <p className="rounded-xl bg-paper p-4 text-ink-soft"><b className="text-ink">Customer note:</b> {o.customerNote}</p>}

          {!o.shipment?.shiprocketOrderId && ['Confirmed', 'Packed'].includes(o.status) && (o.payment.method === 'cod' || o.payment.status === 'Paid') && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4">
              <div><p className="font-medium">Ship with Shiprocket</p><p className="text-xs text-muted-foreground">Creates the shipment, assigns a courier (AWB) and requests pickup.</p></div>
              <Button loading={book.isPending} onClick={() => book.mutate()}>Book courier</Button>
            </section>
          )}

          {o.payment.method === 'cashfree' && o.payment.status === 'Paid' && (
            <section className="rounded-xl border border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="font-medium">Refund</p><p className="text-xs text-muted-foreground">{o.payment.refundedAmount ? `${formatINR(o.payment.refundedAmount)} refunded (${o.payment.refundStatus ?? 'pending'})` : 'Sends money back to the customer via Cashfree.'}</p></div>
                {!refund.open && <Button variant="outline" onClick={() => setRefund({ open: true, amount: String(o.total - (o.payment.refundedAmount ?? 0)), reason: '' })}>Refund…</Button>}
              </div>
              {refund.open && (
                <div className="mt-3 grid gap-3 sm:grid-cols-[8rem_1fr_auto]">
                  <Input type="number" value={refund.amount} onChange={(e) => setRefund({ ...refund, amount: e.target.value })} rightAddon="₹" aria-label="Refund amount" />
                  <Input value={refund.reason} onChange={(e) => setRefund({ ...refund, reason: e.target.value })} placeholder="Reason (shown in Cashfree)" aria-label="Refund reason" />
                  <Button variant="danger" disabled={!refund.reason || !Number(refund.amount)} loading={doRefund.isPending} onClick={() => doRefund.mutate()}>Refund</Button>
                </div>
              )}
            </section>
          )}

          {NEXT[o.status].length > 0 && (
            <section className="rounded-xl border border-primary-200 bg-primary-50/50 p-4">
              <h3 className="mb-3 font-semibold">Update status</h3>
              <div className="space-y-3">
                <Select value={next} onChange={(e) => setNext(e.target.value as OrderStatus)} aria-label="New status">
                  <option value="">Move to…</option>
                  {NEXT[o.status].map((s) => <option key={s}>{s}</option>)}
                </Select>
                {next === 'Shipped' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Courier"><Input value={ship.courier} onChange={(e) => setShip({ ...ship, courier: e.target.value })} placeholder="Delhivery" /></Field>
                    <Field label="AWB / tracking no."><Input value={ship.awb} onChange={(e) => setShip({ ...ship, awb: e.target.value })} /></Field>
                    <Field label="Tracking URL" className="sm:col-span-2"><Input value={ship.trackingUrl} onChange={(e) => setShip({ ...ship, trackingUrl: e.target.value })} placeholder="https://" /></Field>
                  </div>
                )}
                {(next === 'Cancelled' || next === 'Returned') && <p className="text-xs text-secondary-700">Stock for these items goes back to inventory{o.payment.status === 'Paid' ? '. Issue the refund from the Cashfree dashboard (automatic refunds arrive in Phase 3).' : '.'}</p>}
                <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional, internal)" />
                <Button disabled={!next} loading={update.isPending} onClick={() => update.mutate()}>Update order</Button>
              </div>
            </section>
          )}

          <section>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Timeline</h3>
            <ol className="relative space-y-4 border-l border-border pl-5">
              {[...o.history].reverse().map((h, k) => (
                <li key={k} className="relative">
                  <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-primary" />
                  <p className="font-medium">{h.status}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(h.at, true)}{h.by ? ` · ${h.by}` : ''}</p>
                  {h.note && <p className="mt-0.5 text-ink-soft">{h.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </Drawer>
  );
}

const Row = ({ label, value, muted }: { label: string; value: string; muted?: boolean }) => (
  <div className={`flex justify-between ${muted ? 'text-xs text-muted-foreground' : 'text-ink-soft'}`}><span>{label}</span><span className="tabular-nums">{value}</span></div>
);

export default function OrdersPage() {
  return <Suspense><Orders /></Suspense>;
}
