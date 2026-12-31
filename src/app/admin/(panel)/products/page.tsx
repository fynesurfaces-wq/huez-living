'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Package, Plus } from 'lucide-react';
import { useCategoryOptions, useList } from '@/lib/admin-client';
import { formatINR } from '@/lib/utils';
import { DataTable, type Column } from '@/components/admin/data-table/DataTable';
import { useTable } from '@/components/admin/useTable';
import { PageHeader, Thumb } from '@/components/admin/ui/misc';
import { Button } from '@/components/admin/ui/Button';
import { Select } from '@/components/admin/ui/Form';
import { ActiveBadge, Badge } from '@/components/admin/ui/Badge';

interface Row { _id: string; name: string; sku: string; category?: { name: string }; price: number; compareAtPrice?: number; stock: number; lowStockThreshold: number; images?: { url: string }[]; isActive: boolean; isFeatured: boolean; isNewArrival: boolean; variants?: { stock: number }[] }

function Products() {
  const router = useRouter();
  const sp = useSearchParams();
  const t = useTable({ isActive: '', category: '', stock: sp.get('stock') ?? '' });
  const { data, isLoading, isFetching } = useList<Row>('products', t.params);
  const { data: cats } = useCategoryOptions();

  const columns: Column<Row>[] = [
    {
      id: 'name', header: 'Product', sortKey: 'name', hideable: false,
      cell: (r) => (
        <div className="flex items-center gap-3">
          <Thumb src={r.images?.[0]?.url} alt={r.name} />
          <div className="min-w-0">
            <p className="truncate font-medium text-ink">{r.name}</p>
            <p className="text-xs text-muted-foreground">{r.sku}{r.variants?.length ? ` · ${r.variants.length} variants` : ''}</p>
          </div>
        </div>
      ),
    },
    { id: 'status', header: 'Status', cell: (r) => <div className="flex gap-1.5"><ActiveBadge active={r.isActive} />{r.isFeatured && <Badge tone="brass">Featured</Badge>}</div> },
    {
      id: 'stock', header: 'Inventory', sortKey: 'stock',
      cell: (r) => {
        const total = r.variants?.length ? r.variants.reduce((a, v) => a + v.stock, 0) : r.stock;
        return <span className={total === 0 ? 'font-medium text-danger' : total <= r.lowStockThreshold ? 'font-medium text-secondary' : 'text-ink-soft'}>{total === 0 ? 'Out of stock' : `${total} in stock`}</span>;
      },
    },
    { id: 'category', header: 'Collection', cell: (r) => <span className="text-ink-soft">{r.category?.name ?? '—'}</span> },
    { id: 'price', header: 'Price', sortKey: 'price', headerClassName: 'text-right', className: 'text-right tabular-nums', cell: (r) => <span>{formatINR(r.price)}{r.compareAtPrice ? <s className="ml-1.5 text-xs text-muted-foreground">{formatINR(r.compareAtPrice)}</s> : null}</span> },
  ];

  return (
    <>
      <PageHeader title="Products" description="Everything you sell — decor, plants, grasses, cushions." actions={<Link href="/admin/products/new"><Button icon={<Plus className="h-4 w-4" />}>Add product</Button></Link>} />
      <DataTable
        columns={columns}
        data={data?.data}
        pagination={data?.pagination}
        rowKey={(r) => r._id}
        state={t.state}
        onStateChange={t.onStateChange}
        isLoading={isLoading}
        isFetching={isFetching}
        storageKey="products"
        searchPlaceholder="Search name, SKU or tag…"
        onRowClick={(r) => router.push(`/admin/products/${r._id}`)}
        toolbar={
          <>
            <Select value={t.filters.isActive} onChange={(e) => t.setFilter('isActive', e.target.value)} containerClassName="w-32" aria-label="Status">
              <option value="">All status</option><option value="true">Active</option><option value="false">Draft</option>
            </Select>
            <Select value={t.filters.stock} onChange={(e) => t.setFilter('stock', e.target.value)} containerClassName="w-36" aria-label="Stock">
              <option value="">All stock</option><option value="low">Low stock</option><option value="out">Out of stock</option>
            </Select>
            <Select value={t.filters.category} onChange={(e) => t.setFilter('category', e.target.value)} containerClassName="w-44" aria-label="Collection">
              <option value="">All collections</option>
              {cats?.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </Select>
          </>
        }
        empty={{ icon: <Package className="h-5 w-5" />, title: 'No products yet', description: 'Add your first product to start selling.', action: <Link href="/admin/products/new"><Button size="sm">Add product</Button></Link> }}
      />
    </>
  );
}

export default function ProductsPage() {
  return <Suspense><Products /></Suspense>;
}
