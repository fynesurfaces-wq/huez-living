import 'server-only';
import { connectDB } from '@/lib/db';
import { Blog, Category, City, Page, Product } from '@/models';
import { DEMO } from './data';
import * as demo from './demo';

/** Everything indexable, for sitemap / llms.txt / merchant feed. Only live content is ever listed. */
export async function getCatalog() {
  if (DEMO) {
    return {
      categories: demo.menu.flatMap((m) => [{ slug: m.slug, name: m.name, updatedAt: undefined as Date | undefined, image: m.image?.url }, ...m.children.map((c) => ({ slug: c.slug, name: c.name, updatedAt: undefined, image: undefined }))]),
      products: [] as ProductRow[],
      blogs: demo.blogs.map((b) => ({ slug: b.slug, title: b.title, updatedAt: undefined as Date | undefined, cover: b.cover?.url })),
      cities: demo.cities.map((c) => ({ slug: c.slug, name: c.name, updatedAt: undefined as Date | undefined })),
      pages: demo.footerPages.map((p) => ({ slug: p.slug, title: p.title, updatedAt: undefined as Date | undefined })),
    };
  }
  await connectDB();
  const [categories, products, blogs, cities, pages] = await Promise.all([
    Category.find({ isActive: true }).select('slug name updatedAt image').lean(),
    Product.find({ isActive: true }).select('name slug sku shortDescription price compareAtPrice stock variants images category gstRate weightGrams updatedAt').populate('category', 'name').lean(),
    Blog.find({ status: 'published', publishedAt: { $lte: new Date() } }).select('slug title updatedAt cover').lean(),
    City.find({ isActive: true }).select('slug name updatedAt').lean(),
    Page.find({ isPublished: true, slug: { $ne: 'about' } }).select('slug title updatedAt').lean(),
  ]);
  return {
    categories: categories.map((c) => ({ slug: c.slug, name: c.name, updatedAt: c.updatedAt, image: c.image?.url })),
    products: products as unknown as ProductRow[],
    blogs: blogs.map((b) => ({ slug: b.slug, title: b.title, updatedAt: b.updatedAt, cover: b.cover?.url })),
    cities: cities.map((c) => ({ slug: c.slug, name: c.name, updatedAt: c.updatedAt })),
    pages: [{ slug: 'about', title: 'Our Story', updatedAt: undefined }, ...pages.map((p) => ({ slug: p.slug, title: p.title, updatedAt: p.updatedAt }))],
  };
}

export interface ProductRow {
  _id: string; name: string; slug: string; sku: string; shortDescription?: string; price: number; compareAtPrice?: number; stock: number;
  variants: { _id: string; name: string; sku: string; price: number; compareAtPrice?: number; stock: number; image?: { url: string } }[];
  images: { url: string; alt?: string }[]; category?: { name: string } | null; weightGrams?: number; updatedAt: Date;
}
