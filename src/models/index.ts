import 'server-only';
import mongoose, { Schema, type HydratedDocument, type InferSchemaType, type Model } from 'mongoose';

/**
 * Huez Living — one MongoDB database, one collection per concern.
 * Card/UPI data is never stored: Cashfree holds it; we keep only references.
 */
const { ObjectId } = Schema.Types;

function model<S extends Schema<any>>(name: string, schema: S): Model<InferSchemaType<S>> {
  type T = InferSchemaType<S>;
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema as unknown as Schema<T>);
}

// ── Shared sub-schemas ────────────────────────────────────
const ImageSchema = new Schema(
  { url: { type: String, required: true }, fileId: String, alt: { type: String, maxlength: 160 } },
  { _id: false }
);
const SeoSchema = new Schema(
  { title: { type: String, maxlength: 70 }, description: { type: String, maxlength: 170 }, keywords: [String] },
  { _id: false }
);
const AddressSchema = new Schema(
  {
    name: String,
    phone: String,
    line1: { type: String, required: true },
    line2: String,
    landmark: String,
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true, match: /^[1-9]\d{5}$/ },
    country: { type: String, default: 'IN' },
  },
  { _id: false }
);

// ── Staff users ───────────────────────────────────────────
const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['superadmin', 'admin', 'editor'], default: 'editor' },
    isActive: { type: Boolean, default: true },
    tokenVersion: { type: Number, default: 0 }, // bump to revoke all sessions
    lastLoginAt: Date,
    // Brute-force protection: account locks after repeated failures
    failedLogins: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, select: false },
  },
  { timestamps: true }
);
export const User = model('User', UserSchema);

// ── Catalog ───────────────────────────────────────────────
const CategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    parent: { type: ObjectId, ref: 'Category', default: null, index: true },
    h1: { type: String, maxlength: 90 }, // the page's single <h1>; defaults to name
    intro: { type: String, maxlength: 600 }, // short, unique lead paragraph
    description: { type: String, maxlength: 20000 }, // rich HTML, unique per category
    image: ImageSchema,
    seo: { type: SeoSchema, default: () => ({}) },
    isActive: { type: Boolean, default: true },
    showInMenu: { type: Boolean, default: true },
    showOnHome: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);
export const Category = model('Category', CategorySchema);

const VariantSchema = new Schema(
  {
    name: { type: String, required: true }, // e.g. "Ivory / 45×45 cm"
    sku: { type: String, required: true, uppercase: true },
    options: { type: Map, of: String }, // { colour: 'Ivory', size: '45×45 cm' }
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    image: ImageSchema,
  },
  { _id: true }
);

const ProductSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    sku: { type: String, required: true, unique: true, uppercase: true },
    category: { type: ObjectId, ref: 'Category', required: true, index: true },
    tags: [{ type: String, lowercase: true, trim: true }],
    shortDescription: { type: String, maxlength: 400 },
    description: { type: String, maxlength: 30000 }, // rich HTML
    highlights: [{ type: String, maxlength: 160 }], // scannable facts (AEO)
    attributes: [{ _id: false, name: { type: String, required: true }, value: { type: String, required: true } }], // Material, Size, Colour, Care…
    price: { type: Number, required: true, min: 0 }, // INR incl. GST
    compareAtPrice: { type: Number, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 5 },
    variants: { type: [VariantSchema], default: [] },
    images: { type: [ImageSchema], default: [] },
    // Shipping & tax
    weightGrams: { type: Number, min: 0 },
    dimensionsCm: { l: Number, w: Number, h: Number },
    hsn: String,
    gstRate: { type: Number, default: 18 },
    // Merchandising
    isActive: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    isMostSold: { type: Boolean, default: false },
    rating: { avg: { type: Number, default: 0 }, count: { type: Number, default: 0 } },
    seo: { type: SeoSchema, default: () => ({}) },
  },
  { timestamps: true }
);
ProductSchema.index({ isActive: 1, category: 1, price: 1 });
ProductSchema.index({ name: 'text', tags: 'text', shortDescription: 'text' });
export const Product = model('Product', ProductSchema);
// Next development reloads can reuse a model compiled before these fields existed.
// Add the missing paths to the reused schema so saves retain the admin switches.
const homepageFlags = ['isFeatured', 'isNewArrival', 'isBestSeller', 'isMostSold'] as const;
const missingHomepageFlags = homepageFlags.filter((flag) => !Product.schema.path(flag));
if (missingHomepageFlags.length) {
  for (const flag of missingHomepageFlags) Product.schema.add({ [flag]: { type: Boolean, default: false } });
  Product.recompileSchema();
}

const ReviewSchema = new Schema(
  {
    product: { type: ObjectId, ref: 'Product', required: true, index: true },
    order: { type: ObjectId, ref: 'Order' },
    name: { type: String, required: true, maxlength: 80 },
    email: { type: String, lowercase: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, maxlength: 120 },
    body: { type: String, maxlength: 3000 },
    verifiedPurchase: { type: Boolean, default: false },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  },
  { timestamps: true }
);
export const Review = model('Review', ReviewSchema);

// ── Customers & orders ────────────────────────────────────
const CustomerSchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: String,
    addresses: { type: [AddressSchema], default: [] },
    acceptsMarketing: { type: Boolean, default: false },
    ordersCount: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    lastOrderAt: Date,
    notes: String,
  },
  { timestamps: true }
);
export const Customer = model('Customer', CustomerSchema);

export const ORDER_STATUSES = ['Pending', 'Confirmed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered', 'Cancelled', 'Returned'] as const;
export const PAYMENT_STATUSES = ['Pending', 'Paid', 'Failed', 'Refunded'] as const;

const OrderSchema = new Schema(
  {
    orderNumber: { type: Number, required: true, unique: true }, // HZ-1001
    customer: { type: ObjectId, ref: 'Customer', required: true, index: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, required: true },
    items: [
      {
        _id: false,
        product: { type: ObjectId, ref: 'Product', required: true },
        variantId: ObjectId,
        name: String,
        variantName: String,
        sku: String,
        image: String,
        price: Number,
        qty: { type: Number, min: 1 },
        lineTotal: Number,
      },
    ],
    shippingAddress: { type: AddressSchema, required: true },
    subtotal: Number,
    discount: { code: String, amount: { type: Number, default: 0 } },
    shippingFee: { type: Number, default: 0 },
    codFee: { type: Number, default: 0 },
    tax: { amount: Number, included: { type: Boolean, default: true } },
    total: { type: Number, required: true },
    payment: {
      method: { type: String, enum: ['cashfree', 'cod'], required: true },
      status: { type: String, enum: PAYMENT_STATUSES, default: 'Pending', index: true },
      cfOrderId: { type: String, index: true, sparse: true },
      cfPaymentId: String,
      sessionId: { type: String, select: false }, // Cashfree payment_session_id (retry payment)
      paidAt: Date,
      refundId: String,
      refundStatus: String,
      refundedAmount: Number,
    },
    accessKey: { type: String, required: true, select: false }, // secret in the customer's order link — order numbers alone reveal nothing
    customerNote: { type: String, maxlength: 500 },
    stockReleased: { type: Boolean, default: false },
    status: { type: String, enum: ORDER_STATUSES, default: 'Pending', index: true },
    shipment: { provider: String, shiprocketOrderId: String, shipmentId: String, awb: String, courier: String, trackingUrl: String, status: String, eta: Date, lastEventAt: Date },
    inventoryCommitted: { type: Boolean, default: false },
    history: [{ _id: false, status: String, note: String, by: String, at: { type: Date, default: Date.now } }],
    notes: String,
  },
  { timestamps: true }
);
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ 'payment.method': 1, 'payment.status': 1, createdAt: 1 }); // unpaid-order sweeper
OrderSchema.index({ 'shipment.awb': 1 }, { sparse: true });
export const Order = model('Order', OrderSchema);

const CouponSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, match: /^[A-Z0-9_-]{3,30}$/ },
    description: String,
    type: { type: String, enum: ['percent', 'fixed', 'free_shipping'], required: true },
    value: { type: Number, default: 0, min: 0 },
    minOrder: { type: Number, default: 0 },
    maxDiscount: Number,
    startsAt: Date,
    endsAt: Date,
    usageLimit: Number,
    usedCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
export const Coupon = model('Coupon', CouponSchema);

// ── Leads ─────────────────────────────────────────────────
const LeadSchema = new Schema(
  {
    type: { type: String, enum: ['contact', 'bulk', 'callback', 'newsletter'], default: 'contact', index: true },
    name: { type: String, maxlength: 100 },
    email: { type: String, lowercase: true },
    phone: String,
    city: String,
    message: { type: String, maxlength: 3000 },
    sourcePage: String,
    status: { type: String, enum: ['new', 'contacted', 'qualified', 'won', 'lost'], default: 'new', index: true },
    notes: [{ _id: false, text: String, by: String, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);
export const Lead = model('Lead', LeadSchema);

// ── Content: blogs, city pages, FAQs ──────────────────────
const BlogSchema = new Schema(
  {
    title: { type: String, required: true, maxlength: 140 }, // also the page <h1>
    slug: { type: String, required: true, unique: true, lowercase: true },
    excerpt: { type: String, maxlength: 400 },
    body: { type: String, maxlength: 100000 }, // rich HTML
    cover: ImageSchema,
    author: { type: String, default: 'Huez Living Editorial' },
    category: String,
    tags: [String],
    relatedProducts: [{ type: ObjectId, ref: 'Product' }],
    status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true },
    publishedAt: Date,
    readingMinutes: Number,
    seo: { type: SeoSchema, default: () => ({}) },
  },
  { timestamps: true }
);
export const Blog = model('Blog', BlogSchema);

const CitySchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    state: { type: String, required: true },
    h1: { type: String, maxlength: 90 }, // unique H1, e.g. "Home Decor Delivered Across Pune"
    intro: { type: String, maxlength: 800 },
    banner: ImageSchema,
    // Real, city-specific facts (no city-name swapping — see doorway-page guidance)
    delivery: { minDays: Number, maxDays: Number, codAvailable: { type: Boolean, default: true }, samplePincode: String, lastCheckedAt: Date },
    sections: [{ _id: false, heading: String, body: String }], // unique local content (styling for local homes, climate notes for plants…)
    featuredCategories: [{ type: ObjectId, ref: 'Category' }],
    featuredProducts: [{ type: ObjectId, ref: 'Product' }],
    isActive: { type: Boolean, default: false, index: true }, // publish only once content is unique & complete
    seo: { type: SeoSchema, default: () => ({}) },
  },
  { timestamps: true }
);
export const City = model('City', CitySchema);

/**
 * FAQs per page. pageKey examples: home, about, contact, shipping-policy,
 * category:cushions, product:<slug>, city:<slug>, blog:<slug>.
 * Each page gets its own 12 (rendered 6 left / 6 right).
 */
const FaqSchema = new Schema(
  {
    pageKey: { type: String, required: true, unique: true },
    items: {
      type: [{ _id: false, q: { type: String, required: true, maxlength: 250 }, a: { type: String, required: true, maxlength: 1500 } }],
      validate: [(v: unknown[]) => v.length <= 12, 'A page can have at most 12 FAQs'],
    },
  },
  { timestamps: true }
);
export const Faq = model('Faq', FaqSchema);

// ── Settings & counters ───────────────────────────────────
const SettingSchema = new Schema(
  {
    key: { type: String, default: 'store', unique: true },
    storeName: { type: String, default: 'Huez Living' },
    tagline: { type: String, default: '' },
    logo: ImageSchema, // empty until the final logo is chosen
    announcement: String,
    contact: {
      email: String,
      phone: { type: String, default: '+91 90299 12100' },
      whatsapp: String,
      address: { type: String, default: 'Shop No. 213, 2nd Floor, Auris Galleria, Link Road, above ICICI Bank, Malad West, Mumbai' },
    },
    legalName: String,
    gstin: String,
    social: { instagram: String, facebook: String, pinterest: String, youtube: String },
    shipping: { flatRate: { type: Number, default: 0 }, freeAbove: { type: Number, default: 0 } },
    cod: { enabled: { type: Boolean, default: true }, fee: { type: Number, default: 0 }, maxOrder: { type: Number, default: 0 } },
    tax: { pricesIncludeTax: { type: Boolean, default: true }, defaultRate: { type: Number, default: 18 } },
    returns: { windowDays: { type: Number, default: 0 } },
    seo: { title: String, description: String },
  },
  { timestamps: true }
);
SettingSchema.statics.getStore = function () {
  return this.findOneAndUpdate({ key: 'store' }, { $setOnInsert: { key: 'store' } }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });
};
export const Setting = model('Setting', SettingSchema) as Model<InferSchemaType<typeof SettingSchema>> & {
  getStore(): Promise<HydratedDocument<InferSchemaType<typeof SettingSchema>>>;
};

// ── Content pages (About, policies…) ──────────────────────
const PageSchema = new Schema(
  {
    title: { type: String, required: true, maxlength: 120 }, // the page <h1>
    slug: { type: String, required: true, unique: true, lowercase: true },
    intro: { type: String, maxlength: 600 },
    body: { type: String, maxlength: 100000 }, // sanitised HTML
    isPublished: { type: Boolean, default: false, index: true },
    showInFooter: { type: Boolean, default: true },
    seo: { type: SeoSchema, default: () => ({}) },
  },
  { timestamps: true }
);
export const Page = model('Page', PageSchema);

// ── Audit log (who changed what, from where) ──────────────
const AuditSchema = new Schema(
  {
    actor: { type: String, default: 'anonymous' }, // staff name or email tried
    actorId: { type: ObjectId, ref: 'User' },
    action: { type: String, required: true }, // login.success, login.failed, products.update…
    target: String,
    ip: String,
    userAgent: { type: String, maxlength: 300 },
    meta: Schema.Types.Mixed,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
AuditSchema.index({ createdAt: -1 });
AuditSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 60 }); // keep 60 days
export const Audit = model('Audit', AuditSchema);

const CounterSchema = new Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false });
const Counter = model('Counter', CounterSchema);
// ── Small key/value store (e.g. cached Shiprocket token) ──
const KvSchema = new Schema({ _id: String, value: String, expiresAt: Date }, { versionKey: false });
KvSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const Kv = model('Kv', KvSchema);

export async function nextOrderNumber() {
  const doc = await Counter.findOneAndUpdate({ _id: 'order' }, { $inc: { seq: 1 } }, { returnDocument: 'after', upsert: true });
  return 1000 + (doc?.seq ?? 1);
}
