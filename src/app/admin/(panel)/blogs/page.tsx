'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, Plus } from 'lucide-react';
import { useList } from '@/lib/admin-client';
import { formatDate } from '@/lib/utils';
import { DataTable, type Column } from '@/components/admin/data-table/DataTable';
import { useTable } from '@/components/admin/useTable';
import { PageHeader, Tabs, Thumb } from '@/components/admin/ui/misc';
import { Button } from '@/components/admin/ui/Button';
import { ActiveBadge } from '@/components/admin/ui/Badge';

interface Blog { _id: string; title: string; slug: string; status: 'draft' | 'published'; publishedAt?: string; category?: string; cover?: { url: string }; updatedAt: string }

export default function BlogsPage() {
  const router = useRouter();
  const t = useTable({ status: '' }, { sort: '-updatedAt' });
  const { data, isLoading, isFetching } = useList<Blog>('blogs', t.params);
  const columns: Column<Blog>[] = [
    { id: 'title', header: 'Article', sortKey: 'title', hideable: false, cell: (r) => <div className="flex items-center gap-3"><Thumb src={r.cover?.url} alt={r.title} size={48} /><div className="min-w-0"><p className="truncate font-medium">{r.title}</p><p className="text-xs text-muted-foreground">/journal/{r.slug}</p></div></div> },
    { id: 'status', header: 'Status', cell: (r) => <ActiveBadge active={r.status === 'published'} on="Published" /> },
    { id: 'category', header: 'Topic', cell: (r) => <span className="text-ink-soft">{r.category || '—'}</span> },
    { id: 'published', header: 'Published', sortKey: 'publishedAt', cell: (r) => <span className="text-ink-soft">{formatDate(r.publishedAt)}</span> },
    { id: 'updated', header: 'Updated', sortKey: 'updatedAt', cell: (r) => <span className="text-ink-soft">{formatDate(r.updatedAt)}</span> },
  ];
  return (
    <>
      <PageHeader title="Journal" description="Styling guides, plant care and decor stories. Each article has one H1, its own FAQs and Article schema." actions={<Link href="/admin/blogs/new"><Button icon={<Plus className="h-4 w-4" />}>Write article</Button></Link>} />
      <div className="mb-4"><Tabs value={t.filters.status} onChange={(v) => t.setFilter('status', v)} tabs={[{ value: '', label: 'All' }, { value: 'published', label: 'Published' }, { value: 'draft', label: 'Drafts' }]} /></div>
      <DataTable columns={columns} data={data?.data} pagination={data?.pagination} rowKey={(r) => r._id} state={t.state} onStateChange={t.onStateChange} isLoading={isLoading} isFetching={isFetching} searchPlaceholder="Search articles…" onRowClick={(r) => router.push(`/admin/blogs/${r._id}`)}
        empty={{ icon: <BookOpen className="h-5 w-5" />, title: 'No articles yet', description: 'Helpful, original guides build trust with shoppers and AI search engines.', action: <Link href="/admin/blogs/new"><Button size="sm">Write article</Button></Link> }} />
    </>
  );
}
