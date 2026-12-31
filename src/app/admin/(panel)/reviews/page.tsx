'use client';

import { Check, Star, X } from 'lucide-react';
import { useList, useSave } from '@/lib/admin-client';
import { formatDate } from '@/lib/utils';
import { DataTable, type Column } from '@/components/admin/data-table/DataTable';
import { useTable } from '@/components/admin/useTable';
import { PageHeader, Tabs } from '@/components/admin/ui/misc';
import { Button } from '@/components/admin/ui/Button';
import { Badge } from '@/components/admin/ui/Badge';

interface Review { _id: string; product?: { name: string; slug: string }; name: string; rating: number; title?: string; body: string; verifiedPurchase: boolean; status: 'pending' | 'approved' | 'rejected'; createdAt: string }

export default function ReviewsPage() {
  const t = useTable({ status: 'pending' });
  const { data, isLoading, isFetching } = useList<Review>('reviews', t.params);
  const save = useSave('reviews', { success: 'Review updated' });

  const columns: Column<Review>[] = [
    {
      id: 'review', header: 'Review', hideable: false,
      cell: (r) => (
        <div className="max-w-xl">
          <div className="flex items-center gap-2">
            <span className="flex text-primary" aria-label={`${r.rating} out of 5`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`h-3.5 w-3.5 ${i < r.rating ? 'fill-current' : 'opacity-25'}`} />)}</span>
            {r.verifiedPurchase && <Badge tone="green">Verified buyer</Badge>}
          </div>
          {r.title && <p className="mt-1 font-medium">{r.title}</p>}
          <p className="mt-0.5 line-clamp-3 text-sm text-ink-soft">{r.body}</p>
          <p className="mt-1 text-xs text-muted-foreground">{r.name} · {r.product?.name ?? 'Deleted product'} · {formatDate(r.createdAt)}</p>
        </div>
      ),
    },
    {
      id: 'actions', header: '', className: 'text-right', hideable: false,
      cell: (r) => (
        <div className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          {r.status !== 'approved' && <Button size="sm" variant="secondary" icon={<Check className="h-3.5 w-3.5" />} onClick={() => save.mutate({ id: r._id, data: { status: 'approved' } })}>Approve</Button>}
          {r.status !== 'rejected' && <Button size="sm" variant="outline" icon={<X className="h-3.5 w-3.5" />} onClick={() => save.mutate({ id: r._id, data: { status: 'rejected' } })}>Reject</Button>}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Reviews" description="Only approved reviews appear on product pages and in review schema." />
      <div className="mb-4">
        <Tabs value={t.filters.status} onChange={(v) => t.setFilter('status', v)} tabs={[{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }, { value: '', label: 'All' }]} />
      </div>
      <DataTable columns={columns} data={data?.data} pagination={data?.pagination} rowKey={(r) => r._id} state={t.state} onStateChange={t.onStateChange} isLoading={isLoading} isFetching={isFetching} searchPlaceholder="Search reviews…"
        empty={{ icon: <Star className="h-5 w-5" />, title: 'Nothing to moderate', description: 'New customer reviews land here for approval.' }} />
    </>
  );
}
