import Image from 'next/image';
import type { Img } from '@/lib/store/types';

export const studioBannerImage: Img = {
  url: '/banner/spacejoy-hWwP4LTGEQA-unsplash.jpg',
  alt: 'Warm living room with layered cushions and greenery',
};

/** Shared image header for storefront pages. */
export function StoreBanner({ eyebrow, title, intro, image, compact = false, contain = false, children }: {
  eyebrow: string; title: string; intro?: string; image?: Img | null; compact?: boolean; contain?: boolean; children?: React.ReactNode;
}) {
  const photo = image?.url ? image : studioBannerImage;
  return (
    <section className={`store-banner${compact ? ' store-banner-compact' : ''}`}>
      <div className="store-banner-content">
        <p className="location-kicker">{eyebrow}</p>
        <h1>{title}</h1>
        {intro && <p className="store-banner-intro">{intro}</p>}
        {children}
      </div>
      <div className="store-banner-media">
        <Image src={photo.url} alt={photo.alt || title} fill priority sizes="(min-width:1024px) 50vw, 100vw" className={contain ? 'object-contain' : 'object-cover'} />
      </div>
    </section>
  );
}
