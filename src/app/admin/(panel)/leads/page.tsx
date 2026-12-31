'use client';

import { useState } from 'react';
import { Inbox, Mail, Phone } from 'lucide-react';
import { useList, useOne, useSave } from '@/lib/admin-client';
import { formatDate } from '@/lib/utils';
import { DataTable, type Column } from '@/components/admin/data-table/DataTable';
import { useTable } from '@/components/admin/useTable';
import { PageHeader, Spinner, Tabs } from '@/components/admin/ui/misc';
import { Button } from '@/components/admin/ui/Button';
import { Select, Textarea } from '@/components/admin/ui/Form';
import { Drawer } from '@/components/admin/ui/Overlay';
import { Badge, LeadStatusBadge } from '@/components/admin/ui/Badge';

interface Lead { _id: string; type: 'contact' | 'bulk' | 'callback' | 'newsletter'; name?: string; email?: string; phone?: string; city?: string; message?: string; sourcePage?: string; status: string; notes?: { text: string; by: string; at: string }[]; createdAt: string }
const TYPE_LABEL: Record<Lead['type'], string> = { contact: 'Contact form', bulk: 'Bulk / corporate', callback: 'Callback', newsletter: 'Newsletter' };
const STATUSES = ['new', 'contacted', 'qualified', 'won', 'lost'];

export default function LeadsPage() {
  const t = useTable({ type: '', status: '' });
  const { data, isLoading, isFetching } = useList<Lead>('leads', t.params);
  const [openId, setOpenId] = useState<string | null>(null);

  const columns: Column<Lead>[] = [
    { id: 'who', header: 'Lead', hideable: false, cell: (r) => <div><p className="font-medium">{r.name || r.email || r.phone}</p><p className="text-xs text-muted-foreground">{[r.email, r.phone].filter(Boolean).join(' · ')}</p></div> },
    { id: 'type', header: 'Type', sortKey: 'type', cell: (r) => <Badge tone={r.type === 'bulk' ? 'brass' : 'gray'}>{TYPE_LABEL[r.type]}</Badge> },
    { id: 'city', header: 'City', cell: (r) => <span className="text-ink-soft">{r.city ?? '—'}</span> },
    { id: 'message', header: 'Message', cell: (r) => <span className="line-clamp-1 max-w-xs text-ink-soft">{r.message ?? '—'}</span> },
    { id: 'status', header: 'Status', sortKey: 'status', cell: (r) => <LeadStatusBadge status={r.status} /> },
    { id: 'date', header: 'Received', sortKey: 'createdAt', cell: (r) => <span className="text-ink-soft">{formatDate(r.createdAt, true)}</span> },
  ];

  return (
    <>
      <PageHeader title="Leads" description="Enquiries from contact forms, bulk orders, callbacks and newsletter sign-ups." />
      <div className="mb-4 overflow-x-auto"><Tabs value={t.filters.status} onChange={(v) => t.setFilter('status', v)} tabs={[{ value: '', label: 'All' }, ...STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))]} /></div>
      <DataTable
        columns={columns} data={data?.data} pagination={data?.pagination} rowKey={(r) => r._id} state={t.state} onStateChange={t.onStateChange} isLoading={isLoading} isFetching={isFetching}
        searchPlaceholder="Search name, email, phone, city…" onRowClick={(r) => setOpenId(r._id)} storageKey="leads"
        toolbar={<Select value={t.filters.type} onChange={(e) => t.setFilter('type', e.target.value)} containerClassName="w-44" aria-label="Type"><option value="">All types</option>{Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>}
        empty={{ icon: <Inbox className="h-5 w-5" />, title: 'No leads yet', description: 'Form submissions from the store will appear here.' }}
      />
      <LeadDrawer id={openId} onClose={() => setOpenId(null)} />
    </>
  );
}

function LeadDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data: l } = useOne<Lead>('leads', id);
  const [note, setNote] = useState('');
  const save = useSave('leads', { success: 'Lead updated', onSaved: () => setNote('') });
  return (
    <Drawer open={!!id} onClose={onClose} title={l?.name || l?.email || 'Lead'} description={l ? `${TYPE_LABEL[l.type]} · ${formatDate(l.createdAt, true)}` : undefined}>
      {!l ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <div className="space-y-6 text-sm">
          <div className="flex flex-wrap gap-2">
            {l.email && <a href={`mailto:${l.email}`}><Button variant="outline" size="sm" icon={<Mail className="h-3.5 w-3.5" />}>{l.email}</Button></a>}
            {l.phone && <a href={`tel:${l.phone}`}><Button variant="outline" size="sm" icon={<Phone className="h-3.5 w-3.5" />}>{l.phone}</Button></a>}
            {l.phone && <a href={`https://wa.me/${l.phone.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1')}`} target="_blank" rel="noreferrer"><Button variant="secondary" size="sm">WhatsApp</Button></a>}
          </div>
          {l.message && <section><h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Message</h3><p className="whitespace-pre-wrap rounded-xl bg-paper p-4 text-ink-soft">{l.message}</p></section>}
          <dl className="grid grid-cols-2 gap-3 text-ink-soft"><div><dt className="text-xs text-muted-foreground">City</dt><dd>{l.city ?? '—'}</dd></div><div><dt className="text-xs text-muted-foreground">From page</dt><dd className="truncate">{l.sourcePage ?? '—'}</dd></div></dl>
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</h3>
            <Select value={l.status} onChange={(e) => save.mutate({ id: l._id, data: { status: e.target.value } })} containerClassName="w-48">{STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</Select>
          </section>
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Notes</h3>
            <ul className="mb-3 space-y-2">{l.notes?.map((n, i) => <li key={i} className="rounded-xl border border-border p-3"><p className="text-ink-soft">{n.text}</p><p className="mt-1 text-xs text-muted-foreground">{n.by} · {formatDate(n.at, true)}</p></li>)}</ul>
            <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note — call outcome, quote sent…" />
            <Button className="mt-2" size="sm" disabled={!note.trim()} loading={save.isPending} onClick={() => save.mutate({ id: l._id, data: { note } })}>Add note</Button>
          </section>
        </div>
      )}
    </Drawer>
  );
}
