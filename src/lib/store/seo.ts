import type { Metadata } from 'next';
import type { Img, Seo } from './types';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
export const abs = (path: string) => (path.startsWith('http') ? path : `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`);
const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);

/** One place that builds title/description/canonical/OG for every store page. */
export function pageMeta({ title, description, path, seo, image, noindex, type = 'website' }: { title: string; description?: string; path: string; seo?: Seo; image?: Img | null; noindex?: boolean; type?: 'website' | 'article' }): Metadata {
  const t = seo?.title || title;
  const d = clip(seo?.description || description || '', 170);
  const url = abs(path);
  const images = image?.url ? [{ url: abs(image.url), alt: image.alt || t }] : undefined;
  return {
    title: t,
    description: d || undefined,
    alternates: { canonical: url },
    openGraph: { title: t, description: d || undefined, url, siteName: 'Huez Living', locale: 'en_IN', type, images },
    twitter: { card: images ? 'summary_large_image' : 'summary', title: t, description: d || undefined, images: images?.map((i) => i.url) },
    robots: noindex ? { index: false, follow: true } : undefined,
  };
}
