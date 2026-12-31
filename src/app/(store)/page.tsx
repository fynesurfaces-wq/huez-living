import Image from 'next/image';
import Link from 'next/link';
import { Fragment } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { getBlogs, getCities, getFaqs, getHomeCollections, getHomeProducts, getMenu, getSettings } from '@/lib/store/data';
import { pageMeta } from '@/lib/store/seo';
import { formatINR } from '@/lib/utils';
import { FaqSection } from '@/components/store/Faq';
import { Reveal, SplitLines } from '@/components/store/Reveal';
import { WinterPortal } from '@/components/store/WinterPortal';
import { JournalCard } from '@/components/store/JournalCard';
import { CollectionImage } from '@/components/store/CollectionImage';
import { ArrivalsCarousel, Carousel } from '@/components/store/ArrivalsCarousel';

const editorialImage = {
  url: '/banner/lydia-mailloux-Ex9TEVXTrPw-unsplash.jpg',
  alt: 'A bright home corner styled with plants and soft natural light',
};
const detailImage = {
  url: '/banner/spacejoy-hWwP4LTGEQA-unsplash.jpg',
  alt: 'Warm living room with layered cushions, greenery and collected wall art',
};

export async function generateMetadata() {
  const s = await getSettings();
  return pageMeta({ title: s.seo?.title || 'Huez Living — Curated Home Decor, Artificial Plants & Cushions', description: s.seo?.description || 'Shop curated home decor, lifelike artificial plants, hanging grasses, cushions and throws. Delivered across India with easy returns.', path: '/' });
}

export default async function HomePage() {
  const [s, menu, homeCollections, { featured, fresh, bestSellers, mostSold }, blogs, cities, faqs] = await Promise.all([getSettings(), getMenu(), getHomeCollections(), getHomeProducts(), getBlogs(3), getCities(), getFaqs('home')]);
  const promises = [
    s.shipping?.freeAbove ? `Free shipping above ${formatINR(s.shipping.freeAbove)}` : null,
    s.cod?.enabled ? 'Cash on delivery available' : null,
    s.returns?.windowDays ? `${s.returns.windowDays}-day easy returns` : null,
    'Secure payments by Cashfree',
    'Curated in India',
  ].filter(Boolean) as string[];
  const tiles = homeCollections.length > 0 ? homeCollections : menu.slice(0, 4); // Keep the existing home layout until collections are selected.

  return (
    <>
      {/* ── Hero ─────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-ink text-ivory">
        <div className="grain pointer-events-none absolute inset-0 opacity-40" />
        <div className="pointer-events-none absolute -left-40 top-1/4 h-[28rem] w-[28rem] rounded-full bg-sage/20 blur-3xl" />
        <div className="container relative grid items-center gap-9 pb-14 pt-10 sm:gap-12 sm:pb-16 sm:pt-12 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[1fr_.9fr] lg:grid-rows-[minmax(0,1fr)] lg:gap-16 lg:py-8">
          <div>
            <Reveal y={12}><p className="eyebrow !text-brass-300">{s.tagline || 'Curated home decor'}</p></Reveal>
            <h1 className="mt-3 font-display text-display-md font-medium text-ivory sm:mt-4 sm:text-display-lg lg:mt-6 lg:text-display-xl">
              <SplitLines lines={['Home decor', <Fragment key="line-2">that gives every</Fragment>, <Fragment key="line-3">room its <em className="font-normal italic text-brass-300">hue.</em></Fragment>]} />
              <span className="sr-only"> Artificial plants, hanging grasses, cushions and accents, delivered across India.</span>
            </h1>
            <Reveal delay={0.5}>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-stone-300 sm:mt-5 lg:mt-8 lg:text-[17px]">Lifelike plants, trailing grasses, textured cushions and handcrafted accents — chosen to layer beautifully and delivered to your door across India.</p>
              <div className="mt-4 flex flex-wrap gap-2 sm:mt-6 sm:gap-3 lg:mt-10">
                <Link href="/collections" className="btn-light !px-3 !py-2.5 !text-[10px] sm:!px-5 sm:!py-3 sm:!text-[11px] lg:!px-7 lg:!py-3.5 lg:!text-[12.5px]">Shop the collection</Link>
                {menu[1] && <Link href={`/collections/${menu[1].slug}`} className="inline-flex items-center justify-center rounded-full border border-white/45 px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-ivory transition-colors hover:border-brass-300 hover:text-brass-300 sm:px-5 sm:py-3 sm:text-[11px] lg:px-7 lg:py-3.5 lg:text-[12.5px]">{menu[1].name}</Link>}
              </div>
            </Reveal>
          </div>
          <WinterPortal />
        </div>
      </section>

      <section aria-label="Our promises" className="border-y border-sand bg-paper py-4 sm:py-5">
        <div className="container flex flex-wrap justify-center gap-x-6 gap-y-2 sm:gap-x-10">
          {promises.map((p) => (
            <span key={p} className="flex items-center gap-3 font-display text-base italic text-ink-soft sm:text-xl"><span aria-hidden className="text-brass">✦</span>{p}</span>
          ))}
        </div>
      </section>

      {/* ── Collections bento ────────────────────────── */}
      {tiles.length > 0 && (
        <section className="container py-12 sm:py-20 lg:py-28">
          <Reveal className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div><p className="eyebrow">Shop by collection</p><h2 className="mt-3 max-w-xl font-display text-display-lg font-medium text-ink">Layers for every <em className="italic text-brass">corner</em></h2></div>
            <Link href="/collections" className="link-underline self-start text-sm font-semibold uppercase tracking-[0.16em] text-ink sm:self-end">All collections</Link>
          </Reveal>
          <Carousel label="Collections">
            {tiles.map((c, i) => (
              <div key={c._id}>
                <Link href={`/collections/${c.slug}`} className="group relative block overflow-hidden rounded-[1.5rem] bg-sand">
                  {c.image ? <CollectionImage src={c.image.url} alt={c.image.alt || c.name} sizes="(min-width:1024px) 25vw, 82vw" /> : <div className="aspect-[4/3] bg-gradient-to-br from-sage to-ink" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/65 via-ink/5 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-7">
                    <div>
                      <h3 className={`font-display font-medium leading-tight text-ivory ${i === 0 ? 'text-3xl sm:text-4xl' : 'text-2xl'}`}>{c.name}</h3>
                      {i === 0 && c.intro && <p className="mt-2 hidden max-w-sm text-sm text-stone-200 sm:block">{c.intro}</p>}
                    </div>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ivory/90 text-ink transition-all duration-500 ease-premium group-hover:rotate-45 group-hover:bg-brass group-hover:text-white"><ArrowUpRight className="h-5 w-5" /></span>
                  </div>
                </Link>
              </div>
            ))}
          </Carousel>
        </section>
      )}

      {/* ── Featured ────────────────────────────────── */}
      {featured.length > 0 && (
        <section className="bg-paper py-12 sm:py-20 lg:py-28">
          <div className="container">
          <Reveal className="text-center"><p className="eyebrow">Most loved</p><h2 className="mt-3 font-display text-display-lg font-medium text-ink">The Huez edit</h2></Reveal>
            <ArrivalsCarousel products={featured} label="The Huez edit" />
          </div>
        </section>
      )}

      {[{ title: 'Best selling', products: bestSellers }, { title: 'Most sold products', products: mostSold }].map(({ title, products }) => products.length > 0 && (
        <section key={title} className="container py-12 sm:py-16">
          <Reveal><p className="eyebrow">Shop the edit</p><h2 className="mt-3 font-display text-display-lg font-medium text-ink">{title}</h2></Reveal>
          <ArrivalsCarousel products={products} label={title} />
        </section>
      ))}

      {/* ── Editorial band ──────────────────────────── */}
      <section className="relative overflow-hidden bg-ink py-12 text-ivory sm:py-20 lg:py-28">
        <div className="pointer-events-none absolute -left-32 top-10 h-96 w-96 rounded-full bg-terracotta/20 blur-3xl" />
        <div className="container relative grid items-center gap-14 lg:grid-cols-2">
          <Reveal>
            <p className="text-eyebrow uppercase text-brass-300">The Huez way</p>
            <h2 className="mt-5 font-display text-display-lg font-medium leading-[1.02]">Colour, texture <em className="italic text-brass-300">&amp;</em> green — composed, not cluttered.</h2>
            <p className="mt-7 max-w-lg leading-relaxed text-stone-400">We choose every piece to work with the others: earthy ceramics beside trailing grass, a bouclé cushion against linen, brass catching evening light. Build a room slowly, one layer at a time.</p>
            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-white/10 pt-8">
              {[['Curated', 'collections'], [`${menu.length}+`, 'categories'], [s.returns?.windowDays ? `${s.returns.windowDays}-day` : 'Easy', 'returns']].map(([a, b]) => (
                <div key={b}><dt className="sr-only">{b}</dt><dd className="font-display text-4xl text-ivory">{a}</dd><dd className="mt-1 text-xs uppercase tracking-[0.18em] text-stone-500">{b}</dd></div>
              ))}
            </dl>
          </Reveal>
          <Reveal delay={0.15} className="relative">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem]">
              <Image src={editorialImage.url} alt={editorialImage.alt} fill sizes="(min-width:1024px) 45vw, 90vw" className="object-cover" />
            </div>
            <div className="absolute -bottom-10 -left-6 hidden aspect-square w-48 overflow-hidden rounded-[1.5rem] border-8 border-ink sm:block">
              <Image src={detailImage.url} alt={detailImage.alt} fill sizes="200px" className="object-cover" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── New arrivals (horizontal scroll) ─────────── */}
      {fresh.length > 0 && (
        <section className="py-12 sm:py-20">
          <div className="container">
            <Reveal className="flex items-end justify-between gap-6"><div><p className="eyebrow">Just landed</p><h2 className="mt-3 font-display text-display-lg font-medium text-ink">New arrivals</h2></div></Reveal>
          </div>
          <ArrivalsCarousel products={fresh} />
        </section>
      )}

      {/* ── Journal ─────────────────────────────────── */}
      {blogs.length > 0 && (
        <section className="border-t border-sand bg-ivory py-12 sm:py-20 lg:py-28">
          <div className="container">
            <Reveal className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div><p className="eyebrow">The journal</p><h2 className="mt-3 font-display text-display-lg font-medium text-ink">Ideas for <em className="italic text-brass">living well</em></h2></div>
              <Link href="/journal" className="link-underline self-start text-sm font-semibold uppercase tracking-[0.16em] text-ink sm:self-end">Read the journal</Link>
            </Reveal>
            <Carousel label="Journal stories">{blogs.map((b) => <JournalCard key={b._id} b={b} />)}</Carousel>
          </div>
        </section>
      )}

      {/* ── Cities ──────────────────────────────────── */}
      {cities.length > 0 && (
        <section className="container py-12 sm:py-20">
          <Reveal className="rounded-[2rem] bg-sand px-6 py-10 sm:px-14">
            <p className="eyebrow">Delivering across India</p><h2 className="mt-3 font-display text-4xl font-medium text-ink">Find Huez in your city</h2>
            <Carousel label="Cities">{cities.map((c) => <Link key={c._id} href={`/home-decor/${c.slug}`} className="block rounded-2xl border border-brass/20 bg-ivory p-5 font-display text-2xl text-ink transition-colors hover:text-brass">{c.name} <span aria-hidden className="text-brass">↗</span></Link>)}</Carousel>
          </Reveal>
        </section>
      )}

      <FaqSection items={faqs} title="Everything you wanted to ask" />
    </>
  );
}
