import { ourStory } from '@/lib/store/our-story';
import { pageMeta } from '@/lib/store/seo';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Armchair, Lamp, Layers, Leaf, Sprout } from 'lucide-react';

export const metadata = pageMeta({ title: 'Our Story | Huez Living', description: ourStory.intro, path: '/about' });

const storyImages = [
  { src: '/banner/spacejoy-hWwP4LTGEQA-unsplash.jpg', alt: 'Warm living room with layered décor' },
  { src: '/demo/olive-tree.jpg', alt: 'Decorative olive tree' },
  { src: '/demo/boucle-cushion.jpg', alt: 'Textured bouclé cushion' },
];
const collectionIcons = [Sprout, Leaf, Armchair, Layers, Lamp];

export default function OurStoryPage() {
  return (
    <article className="container pb-16 pt-5 sm:pb-24 sm:pt-8">
      <section className="grid items-center gap-8 overflow-hidden rounded-[2rem] border border-brass/15 bg-paper p-5 sm:p-8 lg:grid-cols-[1fr_1fr] lg:gap-12 lg:p-12">
        <div>
          <p className="location-kicker">{ourStory.title} · Huez Living</p>
          <h1 className="mt-4 font-display text-4xl font-medium leading-tight text-ink sm:text-5xl lg:text-6xl">{ourStory.headline}</h1>
          <div className="mt-6 space-y-4 border-l-2 border-brass pl-5 text-base leading-8 text-ink-soft">
            {ourStory.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
        </div>
        <div className="grid min-h-72 grid-cols-2 grid-rows-2 gap-3 sm:min-h-96">
          {storyImages.map((image, index) => (
            <figure key={image.src} className={`relative overflow-hidden rounded-2xl bg-stone-200 ${index === 0 ? 'row-span-2' : ''}`}>
              <Image src={image.src} alt={image.alt} fill priority={index === 0} sizes="(min-width: 1024px) 24vw, 45vw" className="object-cover" />
            </figure>
          ))}
        </div>
      </section>

      <section className="py-14 sm:py-20" aria-labelledby="story-collections">
        <p className="location-kicker">What we offer</p>
        <h2 id="story-collections" className="mt-3 font-display text-3xl text-ink sm:text-4xl">Collections for modern living</h2>
        <p className="mt-4 max-w-2xl leading-7 text-ink-soft">Explore greenery, furnishings and accents curated for homes, workplaces and hospitality spaces.</p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ourStory.collections.map((item, index) => {
            const Icon = collectionIcons[index] ?? Lamp;
            return <li key={item.title} className="rounded-2xl border border-brass/15 bg-paper p-6"><Icon className="h-6 w-6 text-brass" /><h3 className="mt-4 font-display text-2xl text-ink">{item.title}</h3><p className="mt-2 text-sm leading-6 text-ink-soft">{item.detail}</p></li>;
          })}
        </ul>
      </section>

      <section className="rounded-[2rem] bg-ink p-7 text-white sm:p-10 lg:p-12">
        <p className="text-xs uppercase tracking-[0.2em] text-brass">Beyond greenery</p>
        <h2 className="mt-3 font-display text-3xl sm:text-4xl">More possibilities for your space</h2>
        <p className="mt-4 max-w-3xl leading-8 text-white/80">{ourStory.beyond}</p>
      </section>
      <section className="py-14 sm:py-20">
        <p className="location-kicker">Our partnerships</p>
        <h2 className="mt-3 font-display text-3xl text-ink sm:text-4xl">Built on relationships</h2>
        <p className="mt-4 max-w-3xl leading-8 text-ink-soft">{ourStory.partnerships}</p>
        <Link href="/contact" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-ink link-underline">Contact our team <ArrowUpRight className="h-4 w-4" /></Link>
      </section>
      <section className="grid gap-4 md:grid-cols-2" aria-label="Our vision and promise">
        <div className="rounded-[1.75rem] border border-brass/15 bg-paper p-7 sm:p-9">
          <p className="location-kicker">Our vision</p>
          <h2 className="mt-3 font-display text-3xl text-ink">A trusted décor destination</h2>
          <p className="mt-4 leading-7 text-ink-soft">{ourStory.vision}</p>
        </div>
        <div className="rounded-[1.75rem] border border-brass/15 bg-paper p-7 sm:p-9">
          <p className="location-kicker">Our promise</p>
          <h2 className="mt-3 font-display text-3xl text-ink">Care in every detail</h2>
          <ul className="mt-4 space-y-2 text-ink-soft">{ourStory.promises.map((promise) => <li key={promise}>{promise}</li>)}</ul>
        </div>
      </section>
      <Link href="/collections" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-ink link-underline">Explore collections <ArrowUpRight className="h-4 w-4" /></Link>
    </article>
  );
}
