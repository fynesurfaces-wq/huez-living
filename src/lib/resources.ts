import 'server-only';
import { z } from 'zod';
import type { Model } from 'mongoose';
import { P, type Permission } from './permissions';
import { cleanHtml, escapeRegex, slugify, stripHtml } from './api';
import { Audit, Blog, Category, Page, City, Coupon, Customer, Lead, Order, Product, Review } from '@/models';

// ── Shared zod pieces ─────────────────────────────────────
/**
 * PATCH schema: every field optional and NO defaults. (Zod 4 applies .default()
 * inside .partial(), which would silently reset untouched fields on update.)
 */
function patchOf<T extends z.ZodRawShape>(schema: z.ZodObject<T>) {
  const shape: Record<string, z.ZodType> = {};
  for (const [k, v] of Object.entries(schema.shape)) {
    const field = v as z.ZodType & { removeDefault?: () => z.ZodType };
    shape[k] = (field instanceof z.ZodDefault ? field.removeDefault() : field).optional();
  }
  return z.object(shape);
}
const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const image = z.object({ url: z.string().url().startsWith('https://', 'Image URL must be https'), fileId: z.string().optional(), alt: z.string().max(160).optional() });
const seo = z.object({ title: z.string().max(70, 'Max 70 characters').optional(), description: z.string().max(170, 'Max 170 characters').optional(), keywords: z.array(z.string().max(60)).max(20).optional() }).optional();
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Lowercase letters, numbers and dashes only').max(120).optional();
const money = z.coerce.number().min(0).max(10_000_000);
const optMoney = z.union([money, z.null()]).optional();

export const productSchema = z.object({
  name: z.string().trim().min(2).max(150),
  slug,
  sku: z.string().trim().regex(/^[A-Za-z0-9-]{3,30}$/, 'SKU: 3–30 letters, numbers or dashes').transform((s) => s.toUpperCase()),
  category: id,
  tags: z.array(z.string().trim().toLowerCase().max(40)).max(30).default([]),
  shortDescription: z.string().max(400).optional(),
  description: z.string().max(30000).optional(),
  highlights: z.array(z.string().trim().max(160)).max(10).default([]),
  attributes: z.array(z.object({ name: z.string().trim().min(1).max(40), value: z.string().trim().min(1).max(200) })).max(20).default([]),
  price: money,
  compareAtPrice: optMoney,
  stock: z.coerce.number().int().min(0).default(0),
  lowStockThreshold: z.coerce.number().int().min(0).default(5),
  variants: z
    .array(z.object({ _id: id.optional(), name: z.string().min(1).max(80), sku: z.string().regex(/^[A-Za-z0-9-]{3,30}$/).transform((s) => s.toUpperCase()), options: z.record(z.string(), z.string()).optional(), price: money, compareAtPrice: optMoney, stock: z.coerce.number().int().min(0), image: image.optional() }))
    .max(50)
    .default([]),
  images: z.array(image).max(15).default([]),
  weightGrams: z.coerce.number().min(0).max(100000).optional(),
  dimensionsCm: z.object({ l: z.coerce.number().min(0), w: z.coerce.number().min(0), h: z.coerce.number().min(0) }).partial().optional(),
  hsn: z.string().max(12).optional(),
  gstRate: z.coerce.number().min(0).max(28).default(18),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isMostSold: z.boolean().default(false),
  seo,
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug,
  parent: z.union([id, z.null()]).optional(),
  h1: z.string().max(90).optional(),
  intro: z.string().max(600).optional(),
  description: z.string().max(20000).optional(),
  image: image.optional().nullable(),
  seo,
  isActive: z.boolean().default(true),
  showInMenu: z.boolean().default(true),
  showOnHome: z.boolean().default(false),
  sortOrder: z.coerce.number().int().default(0),
});

export const blogSchema = z.object({
  title: z.string().trim().min(5).max(140),
  slug,
  excerpt: z.string().max(400).optional(),
  body: z.string().max(100000).optional(),
  cover: image.optional().nullable(),
  author: z.string().max(80).optional(),
  category: z.string().max(60).optional(),
  tags: z.array(z.string().max(40)).max(20).default([]),
  relatedProducts: z.array(id).max(12).default([]),
  status: z.enum(['draft', 'published']).default('draft'),
  publishedAt: z.coerce.date().optional().nullable(),
  seo,
});

export const citySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug,
  state: z.string().trim().min(2).max(60),
  h1: z.string().max(90).optional(),
  intro: z.string().max(800).optional(),
  banner: image.nullable().optional(),
  delivery: z.object({ minDays: z.coerce.number().int().min(0).max(30).optional(), maxDays: z.coerce.number().int().min(0).max(30).optional(), codAvailable: z.boolean().optional(), samplePincode: z.string().regex(/^[1-9]\d{5}$/).optional() }).optional(),
  sections: z.array(z.object({ heading: z.string().max(120), body: z.string().max(8000) })).max(12).default([]),
  featuredCategories: z.array(id).max(12).default([]),
  featuredProducts: z.array(id).max(12).default([]),
  isActive: z.boolean().default(false),
  seo,
});

const couponBase = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, 'Code: 3–30 letters, numbers, _ or -'),
  description: z.string().max(200).optional(),
  type: z.enum(['percent', 'fixed', 'free_shipping']),
  value: z.coerce.number().min(0).default(0),
  minOrder: z.coerce.number().min(0).default(0),
  maxDiscount: optMoney,
  startsAt: z.coerce.date().optional().nullable(),
  endsAt: z.coerce.date().optional().nullable(),
  usageLimit: z.union([z.coerce.number().int().min(1), z.null()]).optional(),
  isActive: z.boolean().default(true),
});
export const couponSchema = couponBase.refine((c) => c.type !== 'percent' || c.value <= 90, { path: ['value'], message: 'Percentage cannot exceed 90' });

export const RESERVED_SLUGS = ['admin', 'api', 'about', 'collections', 'products', 'journal', 'home-decor', 'search', 'cart', 'checkout', 'account', 'track-order', 'contact', 'sitemap', 'robots', 'llms'];
export const pageSchema = z.object({
  title: z.string().trim().min(2).max(120),
  slug: slug.refine((s) => !s || !RESERVED_SLUGS.includes(s), 'That URL is reserved by the store'),
  intro: z.string().max(600).optional(),
  body: z.string().max(100000).optional(),
  isPublished: z.boolean().default(false),
  showInFooter: z.boolean().default(true),
  seo,
});

export const leadUpdateSchema = z.object({ status: z.enum(['new', 'contacted', 'qualified', 'won', 'lost']).optional(), note: z.string().trim().min(1).max(2000).optional() });
export const reviewUpdateSchema = z.object({ status: z.enum(['pending', 'approved', 'rejected']) });

// ── Registry ──────────────────────────────────────────────
type Filters = (sp: URLSearchParams) => Record<string, unknown>;
export interface Resource {
  model: Model<any>;
  read: Permission;
  write?: Permission;
  remove?: Permission;
  create?: z.ZodType<any>;
  update?: z.ZodType<any>;
  slugFrom?: string;
  searchFields: string[];
  sortable: string[];
  defaultSort?: string;
  filters?: Filters;
  populate?: string | { path: string; select: string }[];
  listSelect?: string;
  /** final shaping before save: sanitise HTML, derive fields */
  prepare?: (data: Record<string, unknown>) => Record<string, unknown>;
}

const bool = (v: string | null) => (v === 'true' ? true : v === 'false' ? false : undefined);
const stripUndefined = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

export const RESOURCES: Record<string, Resource> = {
  products: {
    model: Product,
    read: P.PRODUCTS_READ,
    write: P.PRODUCTS_WRITE,
    remove: P.PRODUCTS_DELETE,
    create: productSchema,
    update: patchOf(productSchema),
    slugFrom: 'name',
    searchFields: ['name', 'sku', 'tags', 'variants.sku'],
    sortable: ['name', 'sku', 'price', 'stock', 'createdAt', 'updatedAt'],
    populate: [{ path: 'category', select: 'name slug' }],
    listSelect: 'name slug sku category price compareAtPrice stock lowStockThreshold images isActive isFeatured isNewArrival variants.stock updatedAt',
    filters: (sp) => {
      const f: Record<string, unknown> = stripUndefined({ isActive: bool(sp.get('isActive')), category: sp.get('category') || undefined, isFeatured: bool(sp.get('featured')) });
      const s = sp.get('stock');
      if (s === 'out') f.stock = 0;
      if (s === 'low') f.$expr = { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$lowStockThreshold'] }] };
      return f;
    },
    prepare: (d) => ({ ...d, description: cleanHtml(d.description as string) }),
  },
  categories: {
    model: Category,
    read: P.CATEGORIES_READ,
    write: P.CATEGORIES_WRITE,
    remove: P.CATEGORIES_WRITE,
    create: categorySchema,
    update: patchOf(categorySchema),
    slugFrom: 'name',
    searchFields: ['name', 'slug'],
    sortable: ['name', 'sortOrder', 'createdAt'],
    defaultSort: 'sortOrder',
    populate: [{ path: 'parent', select: 'name slug' }],
    filters: (sp) => stripUndefined({ isActive: bool(sp.get('isActive')), parent: sp.get('parent') === 'none' ? null : sp.get('parent') || undefined }),
    prepare: (d) => ({ ...d, description: cleanHtml(d.description as string) }),
  },
  blogs: {
    model: Blog,
    read: P.CONTENT_READ,
    write: P.CONTENT_WRITE,
    remove: P.CONTENT_WRITE,
    create: blogSchema,
    update: patchOf(blogSchema),
    slugFrom: 'title',
    searchFields: ['title', 'slug', 'tags', 'category'],
    sortable: ['title', 'publishedAt', 'createdAt', 'updatedAt'],
    listSelect: 'title slug status publishedAt category cover updatedAt',
    filters: (sp) => stripUndefined({ status: sp.get('status') || undefined }),
    prepare: (d) => {
      const out: Record<string, unknown> = { ...d };
      if (typeof d.body === 'string') {
        out.body = cleanHtml(d.body);
        out.readingMinutes = Math.max(1, Math.round(stripHtml(d.body).split(' ').length / 220));
      }
      if (d.status === 'published' && !d.publishedAt) out.publishedAt = new Date();
      return out;
    },
  },
  cities: {
    model: City,
    read: P.CONTENT_READ,
    write: P.CONTENT_WRITE,
    remove: P.CONTENT_WRITE,
    create: citySchema,
    update: patchOf(citySchema),
    slugFrom: 'name',
    searchFields: ['name', 'state', 'slug'],
    sortable: ['name', 'state', 'updatedAt'],
    defaultSort: 'name',
    listSelect: 'name slug state isActive delivery sections updatedAt',
    filters: (sp) => stripUndefined({ isActive: bool(sp.get('isActive')), state: sp.get('state') || undefined }),
    prepare: (d) => ({ ...d, ...(Array.isArray(d.sections) && { sections: (d.sections as { heading: string; body: string }[]).map((s) => ({ heading: s.heading, body: cleanHtml(s.body) })) }) }),
  },
  pages: {
    model: Page,
    read: P.CONTENT_READ,
    write: P.CONTENT_WRITE,
    remove: P.CONTENT_WRITE,
    create: pageSchema,
    update: patchOf(pageSchema),
    slugFrom: 'title',
    searchFields: ['title', 'slug'],
    sortable: ['title', 'updatedAt'],
    defaultSort: 'title',
    filters: () => ({ slug: { $ne: 'about' } }),
    prepare: (d) => ({ ...d, ...(typeof d.body === 'string' && { body: cleanHtml(d.body) }) }),
  },
  coupons: {
    model: Coupon,
    read: P.COUPONS_READ,
    write: P.COUPONS_WRITE,
    remove: P.COUPONS_WRITE,
    create: couponSchema,
    update: patchOf(couponBase),
    searchFields: ['code', 'description'],
    sortable: ['code', 'usedCount', 'createdAt', 'endsAt'],
    filters: (sp) => stripUndefined({ isActive: bool(sp.get('isActive')) }),
  },
  leads: {
    model: Lead,
    read: P.LEADS_READ,
    write: P.LEADS_WRITE,
    remove: P.LEADS_WRITE,
    update: leadUpdateSchema,
    searchFields: ['name', 'email', 'phone', 'city', 'message'],
    sortable: ['createdAt', 'status', 'type'],
    filters: (sp) => stripUndefined({ type: sp.get('type') || undefined, status: sp.get('status') || undefined }),
  },
  customers: {
    model: Customer,
    read: P.CUSTOMERS_READ,
    searchFields: ['name', 'email', 'phone'],
    sortable: ['name', 'ordersCount', 'totalSpent', 'lastOrderAt', 'createdAt'],
    filters: (sp) => stripUndefined({ acceptsMarketing: bool(sp.get('marketing')), ...(sp.get('repeat') === 'true' && { ordersCount: { $gte: 2 } }) }),
  },
  reviews: {
    model: Review,
    read: P.PRODUCTS_READ,
    write: P.PRODUCTS_WRITE,
    remove: P.PRODUCTS_WRITE,
    update: reviewUpdateSchema,
    searchFields: ['name', 'title', 'body'],
    sortable: ['createdAt', 'rating'],
    populate: [{ path: 'product', select: 'name slug' }],
    filters: (sp) => stripUndefined({ status: sp.get('status') || undefined }),
  },
  activity: {
    model: Audit,
    read: P.USERS_MANAGE,
    searchFields: ['actor', 'action', 'target', 'ip'],
    sortable: ['createdAt', 'action'],
    filters: (sp) => {
      const a = sp.get('action');
      return a ? { action: new RegExp(`^${a.replace(/[^a-z.]/g, '')}`) } : {};
    },
  },
  orders: {
    model: Order,
    read: P.ORDERS_READ,
    searchFields: ['email', 'phone', 'shippingAddress.name', 'items.sku', 'shipment.awb'],
    sortable: ['orderNumber', 'total', 'createdAt', 'status'],
    listSelect: 'orderNumber email phone shippingAddress.name shippingAddress.city total status payment.status payment.method createdAt items.qty',
    filters: (sp) => {
      const f: Record<string, unknown> = stripUndefined({ status: sp.get('status') || undefined, 'payment.status': sp.get('payment') || undefined, 'payment.method': sp.get('method') || undefined });
      const from = sp.get('from');
      const to = sp.get('to');
      if (from || to) f.createdAt = stripUndefined({ $gte: from ? new Date(from) : undefined, $lte: to ? new Date(to) : undefined });
      return f;
    },
  },
};

/** Make a slug unique within a collection: base, base-2, base-3… */
export async function uniqueSlug(r: Resource, source: string, excludeId?: string) {
  const base = slugify(source) || 'item';
  const taken = await r.model
    .find({ slug: new RegExp(`^${escapeRegex(base)}(-\\d+)?$`), ...(excludeId && { _id: { $ne: excludeId } }) })
    .select('slug')
    .lean<{ slug: string }[]>();
  const set = new Set(taken.map((t) => t.slug));
  if (!set.has(base)) return base;
  let i = 2;
  while (set.has(`${base}-${i}`)) i += 1;
  return `${base}-${i}`;
}

export { cityReadiness } from './city-readiness';
