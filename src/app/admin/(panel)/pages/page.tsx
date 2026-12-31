'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FileText, Plus } from 'lucide-react';
import { useList, useSave } from '@/lib/admin-client';
import { formatDate } from '@/lib/utils';
import { DataTable, type Column } from '@/components/admin/data-table/DataTable';
import { useTable } from '@/components/admin/useTable';
import { PageHeader } from '@/components/admin/ui/misc';
import { Button } from '@/components/admin/ui/Button';
import { ActiveBadge } from '@/components/admin/ui/Badge';

interface Row { _id: string; title: string; slug: string; isPublished: boolean; updatedAt: string }
const SUGGESTED: [string, string][] = [['Shipping Policy', 'shipping-policy'], ['Returns & Refunds', 'returns-policy'], ['Privacy Policy', 'privacy-policy'], ['Terms of Service', 'terms']];

export default function PagesList() {
  const router = useRouter();
  const t = useTable({}, { sort: 'title', limit: 50 });
  const { data, isLoading, isFetching } = useList<Row>('pages', t.params);
  const create = useSave<{ _id: string }>('pages', { success: 'Draft page created', onSaved: (d) => router.push(`/admin/pages/${d._id}`) });
  const existing = new Set(data?.data.map((p) => p.slug));
  const missing = SUGGESTED.filter(([, s]) => !existing.has(s));
  const columns: Column<Row>[] = [
    { id: 'title', header: 'Page', sortKey: 'title', hideable: false, cell: (r) => <div><p className="font-medium">{r.title}</p><p className="text-xs text-muted-foreground">/{r.slug}</p></div> },
    { id: 'status', header: 'Status', cell: (r) => <ActiveBadge active={r.isPublished} on="Published" /> },
    { id: 'updated', header: 'Updated', sortKey: 'updatedAt', cell: (r) => <span className="text-ink-soft">{formatDate(r.updatedAt)}</span> },
  ];
  return (
    <>
      <PageHeader title="Pages" description="Manage shipping, returns, privacy, terms and other published content." actions={<Link href="/admin/pages/new"><Button icon={<Plus className="h-4 w-4" />}>New page</Button></Link>} />
      {!isLoading && missing.length > 0 && (
        <div className="mb-5 rounded-xl border border-primary-200 bg-primary-50/60 p-4 text-sm">
          <p className="font-medium text-ink">Recommended pages not created yet</p>
          <p className="mt-0.5 text-ink-soft">Customers, Cashfree and Google expect these. Create a draft, write your policy, then publish.</p>
          <div className="mt-3 flex flex-wrap gap-2">{missing.map(([title, slug]) => <Button key={slug} size="sm" variant="outline" loading={create.isPending && (create.variables?.data as { slug?: string } | undefined)?.slug === slug} onClick={() => create.mutate({ data: { title, slug, isPublished: false } })}>+ {title}</Button>)}</div>
        </div>
      )}
      <DataTable columns={columns} data={data?.data} pagination={data?.pagination} rowKey={(r) => r._id} state={t.state} onStateChange={t.onStateChange} isLoading={isLoading} isFetching={isFetching} searchPlaceholder="Search pages…" onRowClick={(r) => router.push(`/admin/pages/${r._id}`)}
        empty={{ icon: <FileText className="h-5 w-5" />, title: 'No pages yet' }} />
    </>
  );
}
