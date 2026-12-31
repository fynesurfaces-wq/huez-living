'use client';

import { ScrollText } from 'lucide-react';
import { useList } from '@/lib/admin-client';
import { formatDate } from '@/lib/utils';
import { DataTable, type Column } from '@/components/admin/data-table/DataTable';
import { useTable } from '@/components/admin/useTable';
import { PageHeader, Tabs } from '@/components/admin/ui/misc';
import { Badge } from '@/components/admin/ui/Badge';

interface Entry { _id: string; action: string; actor: string; target?: string; ip?: string; userAgent?: string; meta?: Record<string, unknown>; createdAt: string }

const tone = (a: string) => (a === 'login.failed' || a === 'login.locked' || a === 'login.disabled' ? 'red' : a.endsWith('.delete') ? 'terracotta' : a.startsWith('login') || a.startsWith('logout') ? 'blue' : 'gray');
const label = (a: string) => ({ 'login.success': 'Signed in', 'login.failed': 'Failed sign-in', 'login.locked': 'Locked account hit', 'login.disabled': 'Disabled account tried', logout: 'Signed out', 'logout.everywhere': 'Signed out everywhere', 'orders.status': 'Order status' } as Record<string, string>)[a] ?? a.replace('.', ' · ');

export default function ActivityPage() {
  const t = useTable({ action: '' });
  const { data, isLoading, isFetching } = useList<Entry>('activity', t.params);
  const columns: Column<Entry>[] = [
    { id: 'when', header: 'When', sortKey: 'createdAt', cell: (r) => <span className="whitespace-nowrap text-ink-soft">{formatDate(r.createdAt, true)}</span> },
    { id: 'action', header: 'Event', sortKey: 'action', hideable: false, cell: (r) => <Badge tone={tone(r.action)}>{label(r.action)}</Badge> },
    { id: 'actor', header: 'Who', cell: (r) => <span className="font-medium">{r.actor}</span> },
    { id: 'target', header: 'Item', cell: (r) => <span className="font-mono text-xs text-ink-soft">{r.target ?? '—'}</span> },
    { id: 'ip', header: 'IP', cell: (r) => <span className="font-mono text-xs text-muted-foreground">{r.ip ?? '—'}</span> },
    { id: 'device', header: 'Device', defaultHidden: true, cell: (r) => <span className="line-clamp-1 max-w-xs text-xs text-muted-foreground">{r.userAgent}</span> },
  ];
  return (
    <>
      <PageHeader title="Activity log" description="Sign-ins, failed attempts and every change made in the admin — kept for 180 days. Repeated failed sign-ins from one IP usually mean someone is guessing passwords." />
      <div className="mb-4 overflow-x-auto">
        <Tabs value={t.filters.action} onChange={(v) => t.setFilter('action', v)} tabs={[{ value: '', label: 'All' }, { value: 'login', label: 'Sign-ins' }, { value: 'login.failed', label: 'Failed sign-ins' }, { value: 'orders', label: 'Orders' }, { value: 'products', label: 'Products' }, { value: 'staff', label: 'Staff' }, { value: 'settings', label: 'Settings' }]} />
      </div>
      <DataTable columns={columns} data={data?.data} pagination={data?.pagination} rowKey={(r) => r._id} state={t.state} onStateChange={t.onStateChange} isLoading={isLoading} isFetching={isFetching} storageKey="activity" searchPlaceholder="Search person, IP, item…"
        empty={{ icon: <ScrollText className="h-5 w-5" />, title: 'No activity yet' }} />
    </>
  );
}
