import Link from 'next/link';
import { getFaqs, getMenu, searchProducts } from '@/lib/store/data';
import { pageMeta } from '@/lib/store/seo';
import { FaqSection } from '@/components/store/Faq';
import { ProductCard } from '@/components/store/ProductCard';
import { Stagger, StaggerItem } from '@/components/store/Reveal';
import { StoreBanner } from '@/components/store/StoreBanner';

type Props = { searchParams: Promise<{ q?: string | string[] }> };
const term = (q?: string | string[]) => (Array.isArray(q) ? q[0] : q ?? '').trim().slice(0, 80);

export async function generateMetadata({ searchParams }: Props) {
  const q = term((await searchParams).q);
  return pageMeta({ title: q ? `Search: ${q}` : 'Search', path: '/search', noindex: true });
}

export default async function SearchPage({ searchParams }: Props) {
  const q = term((await searchParams).q);
  const [results, menu, faqs] = await Promise.all([searchProducts(q), getMenu(), getFaqs('search')]);
  return (
    <>
      <section className="container pb-14 pt-5 sm:pb-20 sm:pt-8">
        <StoreBanner compact eyebrow="Search" title={q ? `Results for “${q}”` : 'Search the store'} />
        <form action="/search" className="mt-8 flex max-w-2xl items-center gap-3 border-b border-ink/40 pb-3" role="search">
          <label htmlFor="q" className="sr-only">Search products</label>
          <input id="q" name="q" defaultValue={q} maxLength={80} placeholder="Try “pampas” or “cushion”" className="w-full bg-transparent font-display text-2xl focus:outline-none" />
          <button className="btn-primary px-5 py-2.5">Search</button>
        </form>
        {q && <p className="mt-6 text-sm text-ink-soft">{results.length} {results.length === 1 ? 'piece' : 'pieces'} found</p>}
        {results.length > 0 ? (
          <Stagger className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">{results.map((p) => <StaggerItem key={p._id}><ProductCard p={p} /></StaggerItem>)}</Stagger>
        ) : (
          <div className="mt-14">
            {q && <p className="font-display text-2xl text-ink">We couldn&apos;t find that — browse a collection instead:</p>}
            <ul className="mt-6 flex flex-wrap gap-2.5">{menu.map((m) => <li key={m._id}><Link href={`/collections/${m.slug}`} className="inline-block rounded-full border border-sand px-5 py-2.5 text-sm hover:border-brass hover:text-brass">{m.name}</Link></li>)}</ul>
          </div>
        )}
      </section>
      <FaqSection items={faqs} />
    </>
  );
}
