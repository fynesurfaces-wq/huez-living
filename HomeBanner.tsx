import Link from 'next/link';

/**
 * Huez Living homepage banner. Replaces the existing hero <section> in the home page.
 * Images go in /public/images/hero/. This holds the page's only H1.
 */
export function HomeBanner() {
  return (
    <section className="relative isolate aspect-[390/650] min-h-[600px] w-full overflow-hidden bg-terracotta-700 md:aspect-[12/5] md:max-h-[860px] md:min-h-0">
      <picture>
        <source media="(min-width: 768px)" srcSet="/images/hero/huez-hero-desktop.webp" width={2400} height={1000} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero/huez-hero-mobile.webp"
          width={1080}
          height={1800}
          alt="Ivory sofa with colourful cushions beneath a rail of hanging grasses, with floor plants and ceramic vases against a sunlit terracotta wall"
          fetchPriority="high"
          className="absolute inset-0 -z-10 h-full w-full object-cover object-bottom md:object-right-bottom"
        />
      </picture>

      <div className="flex flex-col items-start gap-3.5 px-6 pt-7 text-ivory md:h-[88%] md:w-[43%] md:justify-center md:gap-[clamp(1rem,1.7vw,2rem)] md:pl-[5.8vw] md:pr-0 md:pt-0">
        <h1 className="font-display text-[clamp(2.6rem,11.8vw,3.6rem)] font-medium leading-[0.98] tracking-[-0.02em] md:text-[clamp(2.2rem,5.2vw,6.5rem)]">
          Home décor <br />
          that gives every <br />
          room its <em>hue.</em>
        </h1>
        <p className="max-w-[26em] text-[15px] font-medium leading-relaxed md:text-sm lg:text-lg">
          Lifelike plants, hanging grasses, cushions and accents, delivered to your door across India.
        </p>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
          <Link
            href="/collections"
            className="inline-flex h-12 items-center rounded-full bg-ivory px-7 text-[15px] font-semibold text-ink transition-colors hover:bg-brass-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivory lg:h-14 lg:px-9"
          >
            Shop the collection
          </Link>
          <Link
            href="/collections/plants"
            className="hidden h-12 items-center text-[15px] font-semibold underline decoration-1 underline-offset-[6px] hover:text-brass-200 lg:inline-flex"
          >
            Explore plants
          </Link>
        </div>
      </div>
    </section>
  );
}
