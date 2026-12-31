import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { notFound } from 'next/navigation';
import { getCategory, getCollectionProducts, getFaqs } from '@/lib/store/data';
import { abs, pageMeta } from '@/lib/store/seo';
import type { CollectionQuery, SortKey } from '@/lib/store/types';
import { FaqSection } from '@/components/store/Faq';
import { JsonLd } from '@/components/store/JsonLd';
import { ProductCard } from '@/components/store/ProductCard';
import { Reveal, Stagger, StaggerItem } from '@/components/store/Reveal';
import { CollectionToolbar } from '@/components/store/CollectionToolbar';
import { cn } from '@/lib/utils';
import { StoreBanner } from '@/components/store/StoreBanner';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const SORTS: SortKey[] = ['featured', 'new', 'price-asc', 'price-desc'];
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const num = (v?: string) => { const n = Number(v); return v && Number.isFinite(n) && n >= 0 && n < 10_000_000 ? Math.floor(n) : undefined; };

/** Whitelist + bounds every query param before it reaches the database. */
function parseQuery(sp: Record<string, string | string[] | undefined>): CollectionQuery {
  const sort = one(sp.sort) as SortKey;
  return { sort: SORTS.includes(sort) ? sort : 'featured', min: num(one(sp.min)), max: num(one(sp.max)), inStock: one(sp.stock) === '1', page: Math.min(200, Math.max(1, Math.floor(Number(one(sp.page)) || 1))) };
}

export async function generateMetadata({ params, searchParams }: Props) {
  const { slug } = await params;
  const c = await getCategory(slug);
  if (!c) return {};
  const q = parseQuery(await searchParams);
  const filtered = q.sort !== 'featured' || q.min !== undefined || q.max !== undefined || q.inStock;
  return pageMeta({
    title: c.h1 || `${c.name} — Shop Online`,
    description: c.intro,
    path: `/collections/${c.slug}${q.page > 1 && !filtered ? `?page=${q.page}` : ''}`,
    seo: c.seo,
    image: c.image,
    noindex: filtered, // filtered/sorted views shouldn't compete with the main page
  });
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const c = await getCategory(slug);
  if (!c) notFound();
  const q = parseQuery(await searchParams);
  const [{ items, total, pages }, faqs] = await Promise.all([getCollectionProducts(c, q), getFaqs(`category:${c.slug}`)]);
  const qs = (patch: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    const merged = { sort: q.sort === 'featured' ? undefined : q.sort, min: q.min, max: q.max, stock: q.inStock ? '1' : undefined, page: undefined as number | undefined, ...patch };
    Object.entries(merged).forEach(([k, v]) => v !== undefined && v !== '' && u.set(k, String(v)));
    const s = u.toString();
    return `/collections/${c.slug}${s ? `?${s}` : ''}`;
  };
  const visiblePages = [...new Set([1, q.page - 1, q.page, q.page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);

  return (
    <>
      <section className="container pt-5 sm:pt-8">
        <StoreBanner eyebrow={c.parent?.name ?? 'Collection'} title={c.h1 || c.name} intro={c.intro} image={c.image}>
          {c.children.length > 0 && <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2" aria-label="Subcollections">{c.children.map((x) => <Link key={x._id} href={`/collections/${x.slug}`} className="text-sm text-[#f4dfc2] underline decoration-[#dfb98c]/50 underline-offset-4 hover:decoration-[#dfb98c]">{x.name}</Link>)}</div>}
        </StoreBanner>
      </section>

      <section className="container py-6 sm:py-8">
        <CollectionToolbar total={total} sort={q.sort} inStock={!!q.inStock} min={q.min} max={q.max} />
        {items.length ? (
          <Stagger className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((p, i) => <StaggerItem key={p._id}><ProductCard p={p} priority={i < 4} /></StaggerItem>)}
          </Stagger>
        ) : (
          <div className="py-24 text-center">
            <p className="font-display text-3xl text-ink">Nothing matches just yet</p>
            <p className="mt-2 text-ink-soft">Try removing a filter, or explore another collection.</p>
            <Link href={`/collections/${c.slug}`} className="btn-outline mt-8">Clear filters</Link>
          </div>
        )}
        {pages > 1 && (
          <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-1 sm:gap-2">
            {q.page > 1 && <Link aria-label="Previous page" href={qs({ page: q.page > 2 ? q.page - 1 : undefined })} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-sand"><ChevronLeft className="h-5 w-5" /></Link>}
            <span className="px-2 text-sm text-ink sm:hidden" aria-current="page">{q.page} / {pages}</span>
            {visiblePages.map((n, i) => (
              <span key={n} className="hidden items-center gap-2 sm:flex">
                {i > 0 && n - visiblePages[i - 1] > 1 && <span aria-hidden className="text-muted-foreground">…</span>}
                <Link href={qs({ page: n > 1 ? n : undefined })} aria-current={n === q.page ? 'page' : undefined} className={cn('flex h-11 w-11 items-center justify-center rounded-full text-sm transition-colors', n === q.page ? 'bg-ink text-ivory' : 'text-ink hover:bg-sand')}>{n}</Link>
              </span>
            ))}
            {q.page < pages && <Link aria-label="Next page" href={qs({ page: q.page + 1 })} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-sand"><ChevronRight className="h-5 w-5" /></Link>}
          </nav>
        )}
      </section>

      {c.description && (
        <section className="container max-w-3xl pb-20">
          <Reveal><div className="prose-huez" dangerouslySetInnerHTML={{ __html: c.description }} /></Reveal>
        </section>
      )}
      <FaqSection items={faqs} title={`${c.name}: your questions`} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: c.h1 || c.name, description: c.intro, url: abs(`/collections/${c.slug}`), mainEntity: { '@type': 'ItemList', numberOfItems: total, itemListElement: items.map((p, i) => ({ '@type': 'ListItem', position: (q.page - 1) * 24 + i + 1, url: abs(`/products/${p.slug}`), name: p.name })) } }} />
    </>
  );
}
