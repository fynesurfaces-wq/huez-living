import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getBlog, getFaqs, getSettings } from '@/lib/store/data';
import { abs, pageMeta, SITE_URL } from '@/lib/store/seo';
import { formatDate } from '@/lib/utils';
import { StoreBanner } from '@/components/store/StoreBanner';
import { FaqSection } from '@/components/store/Faq';
import { JsonLd } from '@/components/store/JsonLd';
import { ProductCard } from '@/components/store/ProductCard';
import { ReadingProgress } from '@/components/store/ReadingProgress';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const b = await getBlog((await params).slug);
  return b ? pageMeta({ title: b.title, description: b.excerpt, path: `/journal/${b.slug}`, seo: b.seo, image: b.cover, type: 'article' }) : {};
}

export default async function ArticlePage({ params }: Props) {
  const b = await getBlog((await params).slug);
  if (!b) notFound();
  const [faqs, s] = await Promise.all([getFaqs(`blog:${b.slug}`), getSettings()]);
  return (
    <>
      <ReadingProgress />
      <article>
        <header className="container pt-5 sm:pt-8">
            <StoreBanner eyebrow={b.category || 'The Huez journal'} title={b.title} intro={b.excerpt} image={b.cover} contain>
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[10px] font-semibold uppercase tracking-[0.13em] text-[#ead9c8] sm:text-xs">
                {b.author && <span>By {b.author}</span>}{b.author && b.publishedAt && <span aria-hidden className="text-brass">✳</span>}{b.publishedAt && <time dateTime={b.publishedAt}>{formatDate(b.publishedAt)}</time>}{b.readingMinutes ? <><span aria-hidden className="text-brass">✳</span><span>{b.readingMinutes} min read</span></> : null}
              </div>
            </StoreBanner>
        </header>
        <div className="container max-w-5xl py-12 sm:py-20">
          <div className="mx-auto max-w-3xl">
            <div className="editorial-rule mb-10" />
            <div className="journal-prose" dangerouslySetInnerHTML={{ __html: b.body ?? '' }} />
            {b.tags.length > 0 && <ul aria-label="Article topics" className="mt-12 flex flex-wrap gap-2 border-t border-sand pt-8">{b.tags.map((t) => <li key={t} className="rounded-full border border-brass/20 bg-paper px-3.5 py-2 text-xs text-ink-soft">#{t}</li>)}</ul>}
            <div className="mt-12 flex flex-col gap-5 rounded-[1.5rem] bg-paper p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"><div><p className="eyebrow">Enjoyed this read?</p><p className="mt-2 font-display text-2xl font-medium text-ink">There’s more inspiration in the journal.</p></div><Link href="/journal" className="btn-primary shrink-0">Explore stories</Link></div>
          </div>
        </div>
      </article>
      {b.relatedProducts.length > 0 && (
        <section className="border-t border-sand bg-paper py-20">
          <div className="container">
            <p className="eyebrow">Bring the idea home</p>
            <h2 className="mt-3 font-display text-display-md font-medium text-ink">Shop pieces from this story</h2>
            <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">{b.relatedProducts.map((p) => <li key={p._id}><ProductCard p={p} /></li>)}</ul>
          </div>
        </section>
      )}
      <FaqSection items={faqs} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: b.title, description: b.excerpt, image: b.cover ? [abs(b.cover.url)] : undefined, datePublished: b.publishedAt, dateModified: b.updatedAt ?? b.publishedAt, author: { '@type': b.author && b.author !== s.storeName ? 'Person' : 'Organization', name: b.author || s.storeName }, publisher: { '@id': `${SITE_URL}/#org` }, mainEntityOfPage: abs(`/journal/${b.slug}`), inLanguage: 'en-IN' }} />
    </>
  );
}
