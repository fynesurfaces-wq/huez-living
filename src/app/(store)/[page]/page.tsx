import { notFound } from 'next/navigation';
import { getFaqs, getPage } from '@/lib/store/data';
import { pageMeta } from '@/lib/store/seo';
import { formatDate } from '@/lib/utils';
import { StoreBanner } from '@/components/store/StoreBanner';
import { FaqSection } from '@/components/store/Faq';
import { Reveal } from '@/components/store/Reveal';

type Props = { params: Promise<{ page: string }> };
const STATIC_FAQ_KEYS = ['about', 'shipping-policy', 'returns-policy', 'privacy-policy', 'terms', 'track-order'];
const valid = (s: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length <= 120;

export async function generateMetadata({ params }: Props) {
  const slug = (await params).page;
  const p = valid(slug) ? await getPage(slug) : null;
  return p ? pageMeta({ title: p.title, description: p.intro, path: `/${p.slug}`, seo: p.seo }) : {};
}

/** About, policies and any other page written in Admin → Pages. Unpublished = 404. */
export default async function ContentPage({ params }: Props) {
  const slug = (await params).page;
  if (!valid(slug)) notFound();
  const p = await getPage(slug);
  if (!p) notFound();
  const faqs = await getFaqs(STATIC_FAQ_KEYS.includes(p.slug) ? p.slug : `page:${p.slug}`);
  return (
    <>
      <article className="container pb-16 pt-5 sm:pb-24 sm:pt-8">
        <StoreBanner compact eyebrow="Huez Living" title={p.title} intro={p.intro} />
        <Reveal className="mx-auto mt-10 max-w-3xl">
          {p.updatedAt && <p className="mb-5 text-xs uppercase tracking-[0.18em] text-muted-foreground">Last updated {formatDate(p.updatedAt)}</p>}
          <div className="prose-huez" dangerouslySetInnerHTML={{ __html: p.body ?? '' }} />
        </Reveal>
      </article>
      <FaqSection items={faqs} />
    </>
  );
}
