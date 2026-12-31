import type { MetadataRoute } from 'next';
import { getCatalog } from '@/lib/store/catalog';
import { abs } from '@/lib/store/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 3600;

/** Every live URL with last-modified dates and its images (image sitemap). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const c = await getCatalog();
  const img = (u?: string) => (u ? [abs(u)] : undefined);
  return [
    { url: abs('/'), changeFrequency: 'daily', priority: 1 },
    { url: abs('/collections'), changeFrequency: 'daily', priority: 0.9 },
    { url: abs('/journal'), changeFrequency: 'weekly', priority: 0.6 },
    { url: abs('/home-decor'), changeFrequency: 'weekly', priority: 0.6 },
    { url: abs('/contact'), changeFrequency: 'yearly', priority: 0.4 },
    { url: abs('/track-order'), changeFrequency: 'yearly', priority: 0.3 },
    ...c.categories.map((x) => ({ url: abs(`/collections/${x.slug}`), lastModified: x.updatedAt, changeFrequency: 'daily' as const, priority: 0.8, images: img(x.image) })),
    ...c.products.map((p) => ({ url: abs(`/products/${p.slug}`), lastModified: p.updatedAt, changeFrequency: 'weekly' as const, priority: 0.8, images: p.images.slice(0, 5).map((i) => abs(i.url)) })),
    ...c.blogs.map((b) => ({ url: abs(`/journal/${b.slug}`), lastModified: b.updatedAt, changeFrequency: 'monthly' as const, priority: 0.6, images: img(b.cover) })),
    ...c.cities.map((x) => ({ url: abs(`/home-decor/${x.slug}`), lastModified: x.updatedAt, changeFrequency: 'monthly' as const, priority: 0.5 })),
    ...c.pages.map((p) => ({ url: abs(`/${p.slug}`), lastModified: p.updatedAt, changeFrequency: 'yearly' as const, priority: 0.3 })),
  ];
}
