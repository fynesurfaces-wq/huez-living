import Image from 'next/image';
import type { Img } from '@/lib/store/types';

export const locationFallbackImage: Img = {
  url: '/banner/spacejoy-hWwP4LTGEQA-unsplash.jpg',
  alt: 'Warm living room with layered cushions and greenery',
};

export function LocationHero({ eyebrow, title, intro, image, children }: { eyebrow: string; title: string; intro?: string; image?: Img | null; children?: React.ReactNode }) {
  const photo = image ?? locationFallbackImage;
  return (
    <section className="location-hero">
      <div className="location-hero-content">
        <p className="location-kicker">{eyebrow}</p>
        <h1>{title}</h1>
        {intro && <p className="location-hero-intro">{intro}</p>}
        {children}
      </div>
      <div className="location-hero-media">
        <Image src={photo.url} alt={photo.alt || title} fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
      </div>
    </section>
  );
}
