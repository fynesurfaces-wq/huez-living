import Link from 'next/link';
import { getCities, getFaqs } from '@/lib/store/data';
import { pageMeta } from '@/lib/store/seo';
import { FaqSection } from '@/components/store/Faq';
import { LocationHero } from '@/components/store/LocationHero';

export const metadata = pageMeta({ title: 'Home Decor Delivery Across India — Cities We Serve', description: 'Huez Living delivers curated home decor, artificial plants and cushions across India. Find delivery times and local styling notes for your city.', path: '/home-decor' });

export default async function CitiesIndex() {
  const [cities, faqs] = await Promise.all([getCities(), getFaqs('cities')]);
  const byState = cities.reduce<Record<string, typeof cities>>((acc, c) => ((acc[c.state] ??= []).push(c), acc), {});
  return (
    <>
      <section className="container pb-14 pt-5 sm:pb-20 sm:pt-8">
        <LocationHero eyebrow="Across India" title="Home decor, delivered to your city" intro="Explore our home accents and greenery, with delivery details and styling ideas for your city.">
          {cities.length > 0 && <a href="#cities" className="location-action mt-6">Find your city ↓</a>}
        </LocationHero>
        <div id="cities" className="scroll-mt-24 pt-12 sm:pt-16">
          <p className="location-kicker !text-[#876044]">Delivery locations</p>
          <h2 className="mt-2 font-display text-4xl font-medium text-[#38271f] sm:text-5xl">Explore by state</h2>
          <span aria-hidden className="mt-4 block h-1 w-16 rounded-full bg-[#a5734d]" />
        </div>
        {cities.length ? (
          <div className="mt-8 columns-1 gap-4 sm:columns-2 lg:columns-3">
            {Object.entries(byState).sort(([a], [b]) => a.localeCompare(b)).map(([state, list]) => (
              <div key={state} className="location-panel mb-4 break-inside-avoid p-4 sm:p-5">
                <h3 className="font-display text-3xl font-medium text-[#493023]">{state}</h3>
                <ul className="mt-3 flex flex-wrap gap-2">{list.map((c) => <li key={c._id}><Link href={`/home-decor/${c.slug}`} className="inline-flex items-center gap-2 rounded-lg border border-[#315c41] bg-[#234b32] px-3 py-2 text-sm font-medium text-white transition-colors hover:border-[#487454] hover:bg-[#315c41]">{c.name}<span aria-hidden>↗</span></Link></li>)}</ul>
              </div>
            ))}
          </div>
        ) : <p className="mt-12 text-ink-soft">City guides are coming soon. We already ship across India — enter your pincode at checkout.</p>}
      </section>
      <FaqSection items={faqs} />
    </>
  );
}
