import 'server-only';
import { Types } from 'mongoose';
import { unstable_cache } from 'next/cache';
import { connectDB } from '@/lib/db';
import { cleanHtml } from '@/lib/api';
import { Blog, Category, City, Faq, Page, Product, Review, Setting } from '@/models';
import * as demo from './demo';
import { enabledHomeSelections } from './home-selections';
import type {
  BlogCard, BlogFull, CategoryFull, CityCard, CityFull, CollectionQuery, ContentPage, Faq as FaqItem,
  MenuCategory, ProductCard, ProductFull, Review as ReviewT, StoreSettings,
} from './types';

/**
 * Storefront data access. Every read is cached (Next data cache) and tagged;
 * admin saves call revalidateTag() so changes appear immediately.
 *
 * STORE_DEMO=1 serves sample data for local previews without a database.
 * It is refused on Vercel so sample products can never reach the live store.
 */
export const DEMO = process.env.STORE_DEMO === '1' && !process.env.VERCEL;
if (process.env.STORE_DEMO === '1' && process.env.VERCEL) console.warn('[store] STORE_DEMO ignored on Vercel');

const TTL = 600; // seconds; tags make changes instant anyway
const plain = <T>(v: unknown): T => JSON.parse(JSON.stringify(v ?? null));
const CARD = 'name slug price compareAtPrice images stock variants.stock variants.price isNewArrival isFeatured isBestSeller isMostSold rating category';
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Stable per-city shuffle: product picks vary by location but stay consistent between crawls. */
function stableShuffle<T>(items: T[], seed: string) {
  const out = [...items];
  let state = 2166136261;
  for (let i = 0; i < seed.length; i++) state = Math.imul(state ^ seed.charCodeAt(i), 16777619) >>> 0;
  for (let i = out.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function cached<A extends unknown[], R>(fn: (...a: A) => Promise<R>, key: string, tags: string[]) {
  const c = unstable_cache(async (...a: A) => { await connectDB(); return fn(...a); }, [key], { revalidate: TTL, tags });
  return c;
}

// ── Settings & navigation ─────────────────────────────────
const _settings = cached(async (): Promise<StoreSettings> => plain(await Setting.getStore()), 'settings', ['store:settings']);
export const getSettings = (): Promise<StoreSettings> => (DEMO ? Promise.resolve(demo.settings) : _settings());

const _menu = cached(async (): Promise<MenuCategory[]> => {
  const cats = plain<{ _id: string; name: string; slug: string; parent?: string | null; image?: { url: string; alt?: string }; intro?: string }[]>(
    await Category.find({ isActive: true, showInMenu: true }).sort({ sortOrder: 1, name: 1 }).select('name slug parent image intro').lean()
  );
  return cats.filter((c) => !c.parent).map((c) => ({ ...c, children: cats.filter((x) => x.parent === c._id).map(({ _id, name, slug }) => ({ _id, name, slug })) }));
}, 'menu', ['store:categories']);
export const getMenu = () => (DEMO ? Promise.resolve(demo.menu) : _menu());

const _homeCollections = cached(async (): Promise<MenuCategory[]> => {
  const cats = plain<{ _id: string; name: string; slug: string; parent?: string | null; image?: { url: string; alt?: string }; intro?: string }[]>(
    await Category.find({ isActive: true, showOnHome: true }).sort({ sortOrder: 1, name: 1 }).select('name slug parent image intro').lean()
  );
  return cats.map((c) => ({ ...c, children: cats.filter((x) => x.parent === c._id).map(({ _id, name, slug }) => ({ _id, name, slug })) }));
}, 'home-collections', ['store:categories']);
export const getHomeCollections = () => (DEMO ? Promise.resolve([]) : _homeCollections());

const _collections = cached(async (): Promise<MenuCategory[]> => {
  const cats = plain<{ _id: string; name: string; slug: string; parent?: string | null; image?: { url: string; alt?: string }; intro?: string }[]>(
    await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).select('name slug parent image intro').lean()
  );
  return cats.filter((c) => !c.parent).map((c) => ({ ...c, children: cats.filter((x) => x.parent === c._id).map(({ _id, name, slug }) => ({ _id, name, slug })) }));
}, 'collections-index', ['store:categories']);
export const getCollections = () => (DEMO ? Promise.resolve(demo.menu) : _collections());

// ── Products ──────────────────────────────────────────────
const _home = cached(async () => {
  const [featured, fresh, bestSellers, mostSold] = await Promise.all([
    Product.find({ isActive: true, isFeatured: true }).sort({ updatedAt: -1, _id: 1 }).select(CARD).populate('category', 'name slug').lean(),
    Product.find({ isActive: true, isNewArrival: true }).sort({ createdAt: -1, _id: 1 }).select(CARD).populate('category', 'name slug').lean(),
    Product.find({ isActive: true, isBestSeller: true }).sort({ updatedAt: -1, _id: 1 }).select(CARD).populate('category', 'name slug').lean(),
    Product.find({ isActive: true, isMostSold: true }).sort({ updatedAt: -1, _id: 1 }).select(CARD).populate('category', 'name slug').lean(),
  ]);
  return enabledHomeSelections({ featured: plain<ProductCard[]>(featured), fresh: plain<ProductCard[]>(fresh), bestSellers: plain<ProductCard[]>(bestSellers), mostSold: plain<ProductCard[]>(mostSold) });
}, 'home-products-independent-flags', ['store:products']);
// Demo products cannot be selected in the admin, so do not feature them on the homepage.
export const getHomeProducts = () => (DEMO ? Promise.resolve({ featured: [], fresh: [], bestSellers: [], mostSold: [] } as ReturnType<typeof enabledHomeSelections>) : _home());

const _category = cached(async (slug: string): Promise<CategoryFull | null> => {
  const c = await Category.findOne({ slug, isActive: true }).populate('parent', 'name slug').lean();
  if (!c) return null;
  const children = await Category.find({ parent: c._id, isActive: true }).sort({ sortOrder: 1 }).select('name slug').lean();
  return plain({ ...c, description: cleanHtml(c.description ?? undefined), children });
}, 'category', ['store:categories']);
export const getCategory = (slug: string) => (DEMO ? Promise.resolve(demo.category(slug)) : _category(slug));

const PAGE_SIZE = 24;
const _collection = cached(async (categoryId: string, childIds: string[], q: CollectionQuery) => {
  const filter: Record<string, unknown> = { isActive: true, category: { $in: [categoryId, ...childIds] } };
  if (q.min !== undefined || q.max !== undefined) filter.price = { ...(q.min !== undefined && { $gte: q.min }), ...(q.max !== undefined && { $lte: q.max }) };
  if (q.inStock) filter.$or = [{ stock: { $gt: 0 } }, { 'variants.stock': { $gt: 0 } }];
  const sort: Record<string, 1 | -1> = q.sort === 'price-asc' ? { price: 1 } : q.sort === 'price-desc' ? { price: -1 } : q.sort === 'new' ? { createdAt: -1 } : { isFeatured: -1, updatedAt: -1 };
  const [items, total] = await Promise.all([
    Product.find(filter).sort({ ...sort, _id: 1 }).skip((q.page - 1) * PAGE_SIZE).limit(PAGE_SIZE).select(CARD).lean(),
    Product.countDocuments(filter),
  ]);
  return { items: plain<ProductCard[]>(items), total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}, 'collection', ['store:products']);
export const getCollectionProducts = (c: CategoryFull, q: CollectionQuery) =>
  DEMO ? Promise.resolve(demo.collection(c.slug, q)) : _collection(c._id, c.children.map((x) => x._id), q);

const _product = cached(async (slug: string): Promise<ProductFull | null> => {
  const p = await Product.findOne({ slug, isActive: true }).populate('category', 'name slug').lean();
  return p ? plain({ ...p, description: cleanHtml(p.description ?? undefined) }) : null;
}, 'product', ['store:products']);
export const getProduct = (slug: string) => (DEMO ? Promise.resolve(demo.product(slug)) : _product(slug));

const _related = cached(async (productId: string, categoryId: string) =>
  plain<ProductCard[]>(await Product.find({ isActive: true, category: categoryId, _id: { $ne: productId } }).sort({ isFeatured: -1, updatedAt: -1 }).limit(8).select(CARD).lean()),
'related', ['store:products']);
export const getRelated = (p: ProductFull) =>
  DEMO ? Promise.resolve(demo.related(p.slug)) : _related(p._id, p.category?._id ?? '');

const _reviews = cached(async (productId: string) =>
  plain<ReviewT[]>(await Review.find({ product: productId, status: 'approved' }).sort({ createdAt: -1 }).limit(20).select('name rating title body verifiedPurchase createdAt').lean()),
'reviews', ['store:reviews']);
export const getReviews = (p: ProductFull) => (DEMO ? Promise.resolve(demo.reviews(p.slug)) : _reviews(p._id));

/** Search is not cached (unbounded keys); inputs are length-limited and regex-escaped. */
export async function searchProducts(q: string): Promise<ProductCard[]> {
  const term = q.trim().slice(0, 80);
  if (term.length < 2) return [];
  if (DEMO) return demo.search(term);
  await connectDB();
  const re = new RegExp(escapeRe(term), 'i');
  return plain(await Product.find({ isActive: true, $or: [{ name: re }, { tags: re }, { shortDescription: re }] }).limit(48).select(CARD).lean());
}

// ── FAQs ──────────────────────────────────────────────────
const _faqs = cached(async (key: string) => plain<FaqItem[]>((await Faq.findOne({ pageKey: key }).lean())?.items ?? []), 'faqs', ['store:faq']);
export const getFaqs = (key: string) => (DEMO ? Promise.resolve(demo.faqs(key)) : _faqs(key));

// ── Journal ───────────────────────────────────────────────
const _blogs = cached(async (limit: number) =>
  plain<BlogCard[]>(await Blog.find({ status: 'published', publishedAt: { $lte: new Date() } }).sort({ publishedAt: -1 }).limit(limit).select('title slug excerpt cover category publishedAt readingMinutes author').lean()),
'blogs', ['store:blogs']);
export const getBlogs = (limit = 30) => (DEMO ? Promise.resolve(demo.blogs.slice(0, limit)) : _blogs(limit));

const _blog = cached(async (slug: string): Promise<BlogFull | null> => {
  const b = await Blog.findOne({ slug, status: 'published', publishedAt: { $lte: new Date() } }).populate({ path: 'relatedProducts', match: { isActive: true }, select: CARD }).lean();
  return b ? plain({ ...b, body: cleanHtml(b.body ?? undefined) }) : null;
}, 'blog', ['store:blogs', 'store:products']);
export const getBlog = (slug: string) => (DEMO ? Promise.resolve(demo.blog(slug)) : _blog(slug));

// ── Cities ────────────────────────────────────────────────
const _cities = cached(async () => plain<CityCard[]>(await City.find({ isActive: true }).sort({ name: 1 }).select('name slug state').lean()), 'cities', ['store:cities']);
export const getCities = () => (DEMO ? Promise.resolve(demo.cities) : _cities());

const _city = cached(async (slug: string): Promise<CityFull | null> => {
  const c = await City.findOne({ slug, isActive: true })
    .populate({ path: 'featuredCategories', match: { isActive: true }, select: 'name slug image' })
    .populate({ path: 'featuredProducts', match: { isActive: true }, select: CARD })
    .lean();
  if (!c) return null;
  const featuredCategories = await Promise.all((c.featuredCategories ?? []).filter(Boolean).map(async (category) => {
    if (!category?._id) return { ...category, products: [] };
    const populated = category as unknown as { _id: Types.ObjectId; slug: string };
    const children = await Category.find({ parent: populated._id, isActive: true }).distinct('_id');
    const items = await Product.find({ isActive: true, category: { $in: [populated._id, ...children] } })
      .sort({ updatedAt: -1, _id: 1 })
      .limit(24)
      .select(CARD)
      .populate('category', 'name slug')
      .lean();
    return { ...category, products: stableShuffle(plain<ProductCard[]>(items), `${slug}:${populated.slug}`).slice(0, 4) };
  }));
  return plain({ ...c, featuredCategories, sections: (c.sections ?? []).map((s) => ({ heading: s.heading ?? '', body: cleanHtml(s.body ?? undefined) ?? '' })) });
}, 'city', ['store:cities', 'store:products', 'store:categories']);
export const getCity = (slug: string) => (DEMO ? Promise.resolve(demo.city(slug)) : _city(slug));

// ── Content pages ─────────────────────────────────────────
const _page = cached(async (slug: string): Promise<ContentPage | null> => {
  const p = await Page.findOne({ slug, isPublished: true }).lean();
  return p ? plain({ ...p, body: cleanHtml(p.body ?? undefined) }) : null;
}, 'page', ['store:pages']);
export const getPage = (slug: string) => (DEMO ? Promise.resolve(demo.page(slug)) : _page(slug));

const _footerPages = cached(async () => plain<{ title: string; slug: string }[]>(await Page.find({ isPublished: true, showInFooter: true, slug: { $ne: 'about' } }).sort({ title: 1 }).select('title slug').lean()), 'footer-pages', ['store:pages']);
export const getFooterPages = async () => DEMO ? demo.footerPages : [{ title: 'Our Story', slug: 'about' }, ...await _footerPages()];

// ── Sitemap helpers (Phase 6 builds the full sitemap) ─────
export const PAGE_SIZE_COLLECTION = PAGE_SIZE;
