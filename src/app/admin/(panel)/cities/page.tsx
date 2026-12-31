'use client';

import { useRouter } from 'next/navigation';
import { MapPin } from 'lucide-react';
import { useList } from '@/lib/admin-client';
import { formatDate } from '@/lib/utils';
import { cityReadiness } from '@/lib/city-readiness';
import { DataTable, type Column } from '@/components/admin/data-table/DataTable';
import { useTable } from '@/components/admin/useTable';
import { PageHeader, Tabs } from '@/components/admin/ui/misc';
import { Badge } from '@/components/admin/ui/Badge';

interface City { _id: string; name: string; slug: string; state: string; isActive: boolean; h1?: string; intro?: string; delivery?: { minDays?: number; maxDays?: number; samplePincode?: string }; sections?: { heading: string; body: string }[]; seo?: { description?: string }; updatedAt: string }

export default function CitiesPage() {
  const router = useRouter();
  const t = useTable({ isActive: '' }, { sort: 'name', limit: 50 });
  const { data, isLoading, isFetching } = useList<City>('cities', t.params);
  const columns: Column<City>[] = [
    { id: 'name', header: 'City', sortKey: 'name', hideable: false, cell: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-muted-foreground">/home-decor/{r.slug}</p></div> },
    { id: 'state', header: 'State', sortKey: 'state', cell: (r) => <span className="text-ink-soft">{r.state}</span> },
    {
      id: 'content', header: 'Content',
      cell: (r) => {
        const c = cityReadiness(r);
        const done = c.checks.filter((x) => x.ok).length;
        return (
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${c.ready ? 'bg-sage' : 'bg-primary-400'}`} style={{ width: `${(done / c.checks.length) * 100}%` }} /></div>
            <span className="text-xs text-muted-foreground">{done}/{c.checks.length}</span>
          </div>
        );
      },
    },
    { id: 'delivery', header: 'Delivery', cell: (r) => <span className="text-ink-soft">{r.delivery?.minDays ? `${r.delivery.minDays}–${r.delivery.maxDays} days` : '—'}</span> },
    { id: 'status', header: 'Status', cell: (r) => (r.isActive ? <Badge tone="green" dot>Live</Badge> : <Badge>Hidden</Badge>) },
    { id: 'updated', header: 'Updated', sortKey: 'updatedAt', cell: (r) => <span className="text-ink-soft">{formatDate(r.updatedAt)}</span> },
  ];
  return (
    <>
      <PageHeader title="City pages" description="One page per metro, each with genuinely local content and real delivery times. A page can go live only after its content checklist is complete." />
      <div className="mb-4"><Tabs value={t.filters.isActive} onChange={(v) => t.setFilter('isActive', v)} tabs={[{ value: '', label: 'All' }, { value: 'true', label: 'Live' }, { value: 'false', label: 'Hidden' }]} /></div>
      <DataTable columns={columns} data={data?.data} pagination={data?.pagination} rowKey={(r) => r._id} state={t.state} onStateChange={t.onStateChange} isLoading={isLoading} isFetching={isFetching} searchPlaceholder="Search city or state…" onRowClick={(r) => router.push(`/admin/cities/${r._id}`)}
        empty={{ icon: <MapPin className="h-5 w-5" />, title: 'No cities', description: 'Run the seed script to add the 50 metro cities.' }} />
    </>
  );
}
