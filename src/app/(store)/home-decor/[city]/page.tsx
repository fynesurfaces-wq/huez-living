import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Banknote, Truck } from 'lucide-react';
import { getCity, getFaqs, getSettings } from '@/lib/store/data';
import { abs, pageMeta, SITE_URL } from '@/lib/store/seo';
import { formatINR } from '@/lib/utils';
import { FaqSection } from '@/components/store/Faq';
import { JsonLd } from '@/components/store/JsonLd';
import { ProductCard } from '@/components/store/ProductCard';
import { LocationHero } from '@/components/store/LocationHero';

type Props = { params: Promise<{ city: string }> };

function cityBanner(c: NonNullable<Awaited<ReturnType<typeof getCity>>>) {
  return c.banner ?? c.featuredCategories.find((x) => x.image)?.image ?? c.featuredProducts.find((p) => p.images[0])?.images[0] ?? null;
}

export async function generateMetadata({ params }: Props) {
  const c = await getCity((await params).city);
  return c ? pageMeta({ title: c.h1 || `Home Decor in ${c.name}`, description: c.seo?.description || c.intro, path: `/home-decor/${c.slug}`, seo: c.seo, image: cityBanner(c) }) : {};
}

/** Only cities that passed the go-live checklist are reachable; others 404. */
export default async function CityPage({ params }: Props) {
  const c = await getCity((await params).city);
  if (!c) notFound();
  const [faqs, s] = await Promise.all([getFaqs(`city:${c.slug}`), getSettings()]);
  const d = c.delivery;
  return (
    <>
      <section className="bg-[#f7efe3]">
        <div className="container pb-8 pt-5 sm:pb-12 sm:pt-8">
          <LocationHero eyebrow={`${c.name}, ${c.state}`} title={c.h1 || `Home decor in ${c.name}`} intro={c.intro} image={cityBanner(c)}>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href={c.featuredCategories.length ? '#city-collections' : '/collections'} className="location-action">Shop collections</Link>
                </div>
              {(d?.minDays && d?.maxDays || d?.codAvailable && s.cod?.enabled || s.shipping?.freeAbove) && (
                <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#ead9c8] sm:text-sm">
                  {d?.minDays && d?.maxDays ? <li className="flex items-center gap-2"><Truck className="h-4 w-4 text-brass-300" /><span>{d.minDays}–{d.maxDays} day typical delivery</span></li> : null}
                  {d?.codAvailable && s.cod?.enabled ? <li className="flex items-center gap-2"><Banknote className="h-4 w-4 text-brass-300" /><span>Cash on delivery available</span></li> : null}
                  {s.shipping?.freeAbove ? <li>Free shipping above {formatINR(s.shipping.freeAbove)}</li> : null}
                </ul>
              )}
          </LocationHero>
        </div>
      </section>
      {c.featuredCategories.length > 0 && (
        <section id="city-collections" className="scroll-mt-24 bg-[#f7efe3] py-10 sm:py-16">
          <div className="container">
            <div className="mb-8"><p className="location-kicker !text-[#876044]">Shop by collection</p><h2 className="mt-2 font-display text-display-md font-medium text-[#38271f]">Picks for {c.name}</h2></div>
            <div className="space-y-5">
              {c.featuredCategories.map((x, i) => (
                <section key={x._id} className="location-panel p-4 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4 sm:gap-5">
                      {x.image && <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-sand sm:h-16 sm:w-16"><Image src={x.image.url} alt={x.image.alt || x.name} fill sizes="64px" className="object-cover" /></div>}
                      <div><p className="eyebrow">0{i + 1} <span className="mx-1 text-brass/50">/</span> Collection</p><h3 className="mt-1 font-display text-2xl font-medium text-ink sm:text-3xl">{x.name}</h3><span aria-hidden className="mt-2 block h-px w-12 bg-brass/70" /></div>
                    </div>
                    <Link href={`/collections/${x.slug}`} className="link-underline mr-1 text-xs font-semibold uppercase tracking-[0.14em] text-ink">Explore collection <span aria-hidden>↗</span></Link>
                  </div>
                  {x.products.length ? (
                    <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-6 lg:grid-cols-4">
                      {x.products.map((p) => <ProductCard key={p._id} p={p} />)}
                    </div>
                  ) : <p className="mt-5 text-sm text-ink-soft">Explore the full {x.name.toLowerCase()} collection for {c.name}.</p>}
                </section>
              ))}
            </div>
          </div>
        </section>
      )}
      {c.sections.length > 0 && (
        <section className="container max-w-6xl py-10 sm:py-16">
          <div className="mb-7 max-w-2xl"><h2 className="font-display text-display-md font-medium leading-tight text-[#38271f]">Living in {c.name}</h2><span aria-hidden className="mt-3 block h-1 w-16 rounded-full bg-[#a5734d]" /></div>
          <div className="grid gap-5 md:grid-cols-2">
            {c.sections.map((sec, i) => (
              <div key={i} className="location-panel p-5 sm:p-7">
                <h3 className="font-display text-2xl font-medium leading-tight text-ink sm:text-3xl">{sec.heading}</h3>
                <span aria-hidden className="mt-3 block h-px w-12 bg-brass/70" />
                <div className="prose-huez mt-4" dangerouslySetInnerHTML={{ __html: sec.body }} />
              </div>
            ))}
          </div>
        </section>
      )}
      {c.featuredProducts.length > 0 && (
        <section className="bg-ivory py-16 sm:py-24">
          <div className="container"><p className="eyebrow">The local favourites</p><h2 className="mt-3 font-display text-display-md font-medium text-ink">Loved in {c.name} homes</h2>
          <div className="mt-9 grid grid-cols-2 gap-x-3 gap-y-9 sm:mt-12 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4">{c.featuredProducts.map((p) => <ProductCard key={p._id} p={p} />)}</div>
          </div>
        </section>
      )}
      <FaqSection items={faqs} title={`Shopping from ${c.name}`} />
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', name: c.h1 || `Home decor in ${c.name}`, url: abs(`/home-decor/${c.slug}`), description: c.seo?.description || c.intro, about: { '@id': `${SITE_URL}/#org` }, spatialCoverage: { '@type': 'City', name: c.name, containedInPlace: { '@type': 'State', name: c.state } } },
        ...c.featuredCategories.map((category) => ({ '@type': 'ItemList', name: `${category.name} in ${c.name}`, itemListElement: category.products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/products/${p.slug}`), name: p.name })) })),
      ] }} />
    </>
  );
}
