'use client';

import { useState } from 'react';
import { BadgePercent, Plus } from 'lucide-react';
import { useList, useRemove, useSave, type FieldError } from '@/lib/admin-client';
import { formatDate, formatINR } from '@/lib/utils';
import { DataTable, type Column } from '@/components/admin/data-table/DataTable';
import { useTable } from '@/components/admin/useTable';
import { PageHeader } from '@/components/admin/ui/misc';
import { Button } from '@/components/admin/ui/Button';
import { Field, Input, Select, Switch } from '@/components/admin/ui/Form';
import { Modal } from '@/components/admin/ui/Overlay';
import { Badge } from '@/components/admin/ui/Badge';
import { ConfirmDialog } from '@/components/admin/ui/ConfirmDialog';
import { fieldErr, toFieldErrors } from '@/components/admin/FormBits';

interface Coupon { _id: string; code: string; description?: string; type: 'percent' | 'fixed' | 'free_shipping'; value: number; minOrder: number; maxDiscount?: number | null; startsAt?: string | null; endsAt?: string | null; usageLimit?: number | null; usedCount: number; isActive: boolean }
type Form = { code: string; description: string; type: Coupon['type']; value: string; minOrder: string; maxDiscount: string; startsAt: string; endsAt: string; usageLimit: string; isActive: boolean };
const EMPTY: Form = { code: '', description: '', type: 'percent', value: '10', minOrder: '0', maxDiscount: '', startsAt: '', endsAt: '', usageLimit: '', isActive: true };
const d = (s?: string | null) => (s ? s.slice(0, 10) : '');

const describe = (c: Coupon) => (c.type === 'percent' ? `${c.value}% off` : c.type === 'fixed' ? `${formatINR(c.value)} off` : 'Free shipping') + (c.minOrder ? ` over ${formatINR(c.minOrder)}` : '');
function state(c: Coupon) {
  const now = Date.now();
  if (!c.isActive) return <Badge>Disabled</Badge>;
  if (c.startsAt && new Date(c.startsAt).getTime() > now) return <Badge tone="blue">Scheduled</Badge>;
  if (c.endsAt && new Date(c.endsAt).getTime() < now) return <Badge>Expired</Badge>;
  if (c.usageLimit && c.usedCount >= c.usageLimit) return <Badge>Used up</Badge>;
  return <Badge tone="green" dot>Active</Badge>;
}

export default function CouponsPage() {
  const t = useTable({ isActive: '' });
  const { data, isLoading, isFetching } = useList<Coupon>('coupons', t.params);
  const [editing, setEditing] = useState<{ id?: string; form: Form } | null>(null);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [deleting, setDeleting] = useState<string | null>(null);
  const save = useSave('coupons', { onSaved: () => setEditing(null) });
  const remove = useRemove('coupons', () => { setDeleting(null); setEditing(null); });
  const f = editing?.form;
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setEditing((e) => e && { ...e, form: { ...e.form, [k]: v } });
  const err = (n: string) => fieldErr(errors, n);

  const open = (c?: Coupon) => {
    setErrors([]);
    setEditing(c ? { id: c._id, form: { code: c.code, description: c.description ?? '', type: c.type, value: String(c.value), minOrder: String(c.minOrder), maxDiscount: c.maxDiscount ? String(c.maxDiscount) : '', startsAt: d(c.startsAt), endsAt: d(c.endsAt), usageLimit: c.usageLimit ? String(c.usageLimit) : '', isActive: c.isActive } } : { form: EMPTY });
  };
  const submit = () => f && save.mutate(
    { id: editing?.id, data: { ...f, value: Number(f.value) || 0, minOrder: Number(f.minOrder) || 0, maxDiscount: f.maxDiscount ? Number(f.maxDiscount) : null, usageLimit: f.usageLimit ? Number(f.usageLimit) : null, startsAt: f.startsAt || null, endsAt: f.endsAt ? `${f.endsAt}T23:59:59+05:30` : null } },
    { onError: (e) => setErrors(toFieldErrors(e)) }
  );

  const columns: Column<Coupon>[] = [
    { id: 'code', header: 'Code', sortKey: 'code', hideable: false, cell: (r) => <div><p className="font-mono font-semibold tracking-wide">{r.code}</p><p className="text-xs text-muted-foreground">{describe(r)}</p></div> },
    { id: 'status', header: 'Status', cell: state },
    { id: 'used', header: 'Used', sortKey: 'usedCount', className: 'tabular-nums', cell: (r) => `${r.usedCount}${r.usageLimit ? ` / ${r.usageLimit}` : ''}` },
    { id: 'ends', header: 'Ends', sortKey: 'endsAt', cell: (r) => <span className="text-ink-soft">{r.endsAt ? formatDate(r.endsAt) : 'No end date'}</span> },
  ];

  return (
    <>
      <PageHeader title="Discounts" description="Coupon codes customers enter at checkout." actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => open()}>Create code</Button>} />
      <DataTable columns={columns} data={data?.data} pagination={data?.pagination} rowKey={(r) => r._id} state={t.state} onStateChange={t.onStateChange} isLoading={isLoading} isFetching={isFetching} onRowClick={open} searchPlaceholder="Search codes…"
        empty={{ icon: <BadgePercent className="h-5 w-5" />, title: 'No discount codes', description: 'Create a code like WELCOME10 for first orders.' }} />
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Edit discount' : 'Create discount'} footer={
        <div className="flex w-full justify-between">
          {editing?.id ? <Button variant="ghost" className="text-danger" onClick={() => setDeleting(editing.id!)}>Delete</Button> : <span />}
          <div className="flex gap-2"><Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button><Button loading={save.isPending} onClick={submit}>Save</Button></div>
        </div>
      }>
        {f && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Code" required error={err('code')} className="sm:col-span-2"><Input value={f.code} onChange={(e) => set('code', e.target.value.toUpperCase().replace(/\s/g, ''))} className="font-mono" invalid={!!err('code')} placeholder="WELCOME10" /></Field>
            <Field label="Type"><Select value={f.type} onChange={(e) => set('type', e.target.value as Form['type'])}><option value="percent">Percentage</option><option value="fixed">Fixed amount</option><option value="free_shipping">Free shipping</option></Select></Field>
            {f.type !== 'free_shipping' && <Field label="Value" error={err('value')}><Input type="number" min={0} value={f.value} onChange={(e) => set('value', e.target.value)} rightAddon={f.type === 'percent' ? '%' : '₹'} /></Field>}
            <Field label="Minimum order"><Input type="number" min={0} value={f.minOrder} onChange={(e) => set('minOrder', e.target.value)} rightAddon="₹" /></Field>
            {f.type === 'percent' && <Field label="Maximum discount" hint="Optional cap"><Input type="number" min={0} value={f.maxDiscount} onChange={(e) => set('maxDiscount', e.target.value)} rightAddon="₹" /></Field>}
            <Field label="Starts"><Input type="date" value={f.startsAt} onChange={(e) => set('startsAt', e.target.value)} /></Field>
            <Field label="Ends"><Input type="date" value={f.endsAt} onChange={(e) => set('endsAt', e.target.value)} /></Field>
            <Field label="Total uses allowed" hint="Empty = unlimited"><Input type="number" min={1} value={f.usageLimit} onChange={(e) => set('usageLimit', e.target.value)} /></Field>
            <Field label="Internal note"><Input value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
            <div className="sm:col-span-2"><Switch checked={f.isActive} onChange={(v) => set('isActive', v)} label="Enabled" /></div>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={() => deleting && remove.mutate(deleting)} loading={remove.isPending} title="Delete this discount code?" message="Customers will no longer be able to use it." />
    </>
  );
}
