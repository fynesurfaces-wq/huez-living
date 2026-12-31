import Link from 'next/link';
import { CollectionImage } from '@/components/store/CollectionImage';
import { getCollections, getFaqs } from '@/lib/store/data';
import { pageMeta } from '@/lib/store/seo';
import { FaqSection } from '@/components/store/Faq';
import { Reveal } from '@/components/store/Reveal';
import { StoreBanner } from '@/components/store/StoreBanner';

export const metadata = pageMeta({ title: 'All Collections — Home Decor, Plants, Grasses & Cushions', description: 'Browse every Huez Living collection: home decor accents, artificial plants, hanging grasses and creepers, cushions and throws, lighting and more.', path: '/collections' });

export default async function CollectionsIndex() {
  const [collections, faqs] = await Promise.all([getCollections(), getFaqs('collections')]);
  return (
    <>
      <section className="container pt-5 sm:pt-8"><StoreBanner eyebrow="The collection edit" title="All collections" intro="Every Huez Living category in one place. Start with a room, a texture or a single statement piece." image={collections.find((c) => c.image)?.image} /></section>
      <section className="container pb-16 pt-10 sm:pb-24">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((c, i) => (
            <Reveal as="li" key={c._id} delay={(i % 3) * 0.08}>
              <Link href={`/collections/${c.slug}`} className="group block">
                {c.image && <CollectionImage src={c.image.url} alt={c.image.alt || c.name} sizes="(min-width:1024px) 31vw, (min-width:640px) 46vw, 92vw" className="rounded-[1.5rem]" />}
                <h2 className="mt-5 font-display text-3xl font-medium text-ink group-hover:text-brass">{c.name}</h2>
                {c.intro && <p className="mt-1.5 line-clamp-2 text-sm text-ink-soft">{c.intro}</p>}
                {c.children.length > 0 && <p className="mt-3 text-xs uppercase tracking-[0.16em] text-muted-foreground">{c.children.map((x) => x.name).join(' · ')}</p>}
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>
      <FaqSection items={faqs} />
    </>
  );
}
