/**
 * SAMPLE DATA for local previews only (STORE_DEMO=1, never on Vercel — see data.ts).
 * Nothing here is written to the database.
 */
import type { BlogCard, BlogFull, CategoryFull, CityCard, CityFull, CollectionQuery, ContentPage, Faq, MenuCategory, ProductCard, ProductFull, Review, StoreSettings } from './types';

const img = (n: string, alt: string) => ({ url: `/demo/${n}.jpg`, alt });

export const settings: StoreSettings = {
  storeName: 'Huez Living',
  tagline: 'Curated Home Decor',
  logo: null,
  announcement: 'Free shipping on orders above ₹1,999 · Cash on delivery available',
  contact: { email: 'hello@example.com', phone: '+91 90299 12100', whatsapp: '', address: 'Shop No. 213, 2nd Floor, Auris Galleria, Link Road, above ICICI Bank, Malad West, Mumbai' },
  legalName: 'Huez Living (sample)',
  gstin: '',
  social: { instagram: 'https://instagram.com/', pinterest: 'https://pinterest.com/' },
  shipping: { flatRate: 99, freeAbove: 1999 },
  cod: { enabled: true, fee: 49, maxOrder: 15000 },
  tax: { pricesIncludeTax: true, defaultRate: 18 },
  returns: { windowDays: 7 },
  seo: { title: 'Huez Living — Curated Home Decor, Plants & Cushions', description: 'Sample preview store.' },
};

const C = (id: string, name: string, slug: string, image: string, intro: string, children: [string, string][] = []): MenuCategory => ({
  _id: id, name, slug, image: img(image, name), intro, children: children.map(([n, s], i) => ({ _id: `${id}-${i}`, name: n, slug: s })),
});
export const menu: MenuCategory[] = [
  C('c1', 'Home Decor', 'home-decor-accents', 'terracotta-vase', 'Vases, sculptures, trays and candle holders that give every room its own hue.', [['Vases & Planters', 'vases-planters'], ['Candles & Holders', 'candles-holders'], ['Trays & Bowls', 'trays-bowls']]),
  C('c2', 'Artificial Plants', 'artificial-plants', 'fiddle-leaf-fig', 'Lifelike, no-maintenance greens — from tabletop succulents to statement floor plants.', [['Floor Plants', 'floor-plants'], ['Table Plants', 'table-plants']]),
  C('c3', 'Hanging Grasses & Creepers', 'hanging-grasses-creepers', 'hanging-grass', 'Trailing grasses, creepers and vines for balconies, shelves and walls.', [['Hanging Grasses', 'hanging-grasses'], ['Creepers & Vines', 'creepers-vines']]),
  C('c4', 'Cushions & Throws', 'cushions-throws', 'boucle-cushion', 'Cushion covers and throws in textures that layer beautifully.', [['Cushion Covers', 'cushion-covers'], ['Throws & Blankets', 'throws-blankets']]),
  C('c5', 'Lighting', 'lighting', 'table-lamp', 'Table lamps and accents that set a warm mood.'),
  C('c6', 'Dried & Faux Florals', 'dried-faux-florals', 'pampas-bunch', 'Pampas, bunnies tails and everlasting stems.'),
];
const catOf = (slug: string) => menu.find((m) => m.slug === slug)!;

const P = (i: number, name: string, cat: string, image: string, price: number, compare: number | null, stock: number, extra: Partial<ProductFull> = {}): ProductFull => ({
  _id: `p${i}`, name, slug: name.toLowerCase().replace(/[—&]/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), sku: `HZ-${100 + i}`,
  price, compareAtPrice: compare, images: [img(image, name), img(image, `${name} — detail`)], stock, variants: [], isNewArrival: i % 4 === 0,
  rating: { avg: 4 + (i % 10) / 10, count: 3 + i * 2 }, category: { name: catOf(cat).name, slug: cat },
  shortDescription: `${name} — a sample product in the ${catOf(cat).name.toLowerCase()} collection, shown for layout preview.`,
  description: '<p>This is preview copy. Your real product description, written in the admin, appears here.</p><h2>Styling notes</h2><p>Pair with natural textures and warm light.</p>',
  highlights: ['Sample highlight one', 'Sample highlight two', 'Sample highlight three'],
  attributes: [{ name: 'Material', value: 'Sample' }, { name: 'Size', value: 'Sample' }, { name: 'Care', value: 'Wipe with a dry cloth' }],
  tags: [], ...extra,
});
const products: ProductFull[] = [
  P(1, 'Terracotta Ribbed Vase — Large', 'home-decor-accents', 'terracotta-vase', 1899, 2499, 24),
  P(2, 'Artificial Fiddle Leaf Fig — 5 ft', 'artificial-plants', 'fiddle-leaf-fig', 6499, null, 6, {
    variants: [
      { _id: 'v1', name: '4 ft', sku: 'HZ-102-4', price: 5299, compareAtPrice: null, stock: 4 },
      { _id: 'v2', name: '5 ft', sku: 'HZ-102-5', price: 6499, compareAtPrice: null, stock: 2 },
      { _id: 'v3', name: '6 ft', sku: 'HZ-102-6', price: 7899, compareAtPrice: 8999, stock: 0 },
    ],
  }),
  P(3, 'Hanging Boston Fern Grass', 'hanging-grasses-creepers', 'hanging-grass', 899, 1199, 40),
  P(4, 'Bouclé Cushion Cover — Ivory', 'cushions-throws', 'boucle-cushion', 749, null, 32),
  P(5, 'Brass Taper Candle Holders, Set of 3', 'home-decor-accents', 'brass-candle-holders', 2299, 2799, 12),
  P(6, 'Ceramic Oval Tray — Bone', 'home-decor-accents', 'ceramic-tray', 1299, null, 0),
  P(7, 'Artificial Monstera in Brass Pot', 'artificial-plants', 'monstera', 3499, 3999, 9),
  P(8, 'Natural Pampas Grass Bunch', 'dried-faux-florals', 'pampas-bunch', 1099, null, 18),
  P(9, 'Washed Linen Throw — Sand', 'cushions-throws', 'linen-throw', 2899, 3499, 7),
  P(10, 'Sage Ceramic Table Lamp', 'lighting', 'table-lamp', 4299, null, 5),
  P(11, 'Artificial Olive Tree — 4 ft', 'artificial-plants', 'olive-tree', 5799, 6499, 3),
  P(12, 'Ivy Creeper Wall Garland', 'hanging-grasses-creepers', 'creeper-vines', 649, null, 50),
  P(13, 'Velvet Cushion Cover — Sage', 'cushions-throws', 'velvet-cushion', 899, 1099, 20),
];
const card = ({ _id, name, slug, price, compareAtPrice, images, stock, variants, isNewArrival, rating, category }: ProductFull): ProductCard => ({ _id, name, slug, price, compareAtPrice, images, stock, variants, isNewArrival, rating, category });

export function category(slug: string): CategoryFull | null {
  const top = menu.find((m) => m.slug === slug);
  const parent = menu.find((m) => m.children.some((c) => c.slug === slug));
  if (top) return { _id: top._id, name: top.name, slug: top.slug, h1: `${top.name} for Modern Indian Homes`, intro: top.intro, description: '<h2>How to choose</h2><p>Preview copy — your collection guide written in the admin appears here.</p>', image: top.image, children: top.children, parent: null };
  if (parent) {
    const c = parent.children.find((x) => x.slug === slug)!;
    return { _id: c._id, name: c.name, slug: c.slug, intro: `A sample sub-collection of ${parent.name.toLowerCase()}.`, children: [], parent: { name: parent.name, slug: parent.slug } };
  }
  return null;
}

export function collection(slug: string, q: CollectionQuery) {
  const top = menu.find((m) => m.slug === slug);
  const parent = menu.find((m) => m.children.some((c) => c.slug === slug));
  let items = products.filter((p) => p.category?.slug === (top ? slug : parent?.slug));
  if (q.min !== undefined) items = items.filter((p) => p.price >= q.min!);
  if (q.max !== undefined) items = items.filter((p) => p.price <= q.max!);
  if (q.inStock) items = items.filter((p) => p.stock > 0);
  if (q.sort === 'price-asc') items = [...items].sort((a, b) => a.price - b.price);
  if (q.sort === 'price-desc') items = [...items].sort((a, b) => b.price - a.price);
  return { items: items.map(card), total: items.length, pages: 1 };
}

export const product = (slug: string) => products.find((p) => p.slug === slug) ?? null;
export const related = (slug: string) => {
  const p = product(slug);
  return products.filter((x) => x.slug !== slug && (x.category?.slug === p?.category?.slug || x._id < 'p6')).slice(0, 4).map(card);
};
export const reviews = (slug: string): Review[] =>
  product(slug) ? [
    { _id: 'r1', name: 'Sample reviewer', rating: 5, title: 'Preview review', body: 'Approved customer reviews appear here.', verifiedPurchase: true, createdAt: '2026-11-02T10:00:00Z' },
    { _id: 'r2', name: 'Another reviewer', rating: 4, title: 'Layout preview', body: 'Only reviews you approve in the admin are shown.', verifiedPurchase: false, createdAt: '2026-10-18T10:00:00Z' },
  ] : [];
export const search = (term: string) => products.filter((p) => p.name.toLowerCase().includes(term.toLowerCase())).map(card);

const sampleFaqs = (topic: string): Faq[] =>
  Array.from({ length: 12 }, (_, i) => ({ q: `Sample question ${i + 1} about ${topic}?`, a: `Preview answer ${i + 1}. In the live store each page shows its own 12 FAQs written in Admin → FAQs.` }));
export const faqs = (key: string): Faq[] => sampleFaqs(key.replace(/^\w+:/, '').replace(/-/g, ' '));

export const blogs: BlogCard[] = [
  { _id: 'b1', title: 'How to Style Hanging Grasses on a Small Balcony', slug: 'style-hanging-grasses-small-balcony', excerpt: 'Preview article — layering trailing greens for depth without crowding a compact balcony.', cover: img('hanging-grass', 'Hanging grass'), category: 'Styling guides', publishedAt: '2026-12-02T06:00:00Z', readingMinutes: 6, author: 'Huez Studio' },
  { _id: 'b2', title: 'Faux Plants That Look Real: What to Check Before You Buy', slug: 'faux-plants-that-look-real', excerpt: 'Preview article — leaf texture, stem wiring and colour variation explained.', cover: img('fiddle-leaf-fig', 'Fiddle leaf fig'), category: 'Plant care', publishedAt: '2026-11-20T06:00:00Z', readingMinutes: 8, author: 'Huez Studio' },
  { _id: 'b3', title: 'A Warm Festive Table with Brass and Terracotta', slug: 'warm-festive-table-brass-terracotta', excerpt: 'Preview article — candlelight, earthy ceramics and a simple colour story.', cover: img('brass-candle-holders', 'Brass candle holders'), category: 'Festive decor', publishedAt: '2026-11-05T06:00:00Z', readingMinutes: 5, author: 'Huez Studio' },
];
export const blog = (slug: string): BlogFull | null => {
  const b = blogs.find((x) => x.slug === slug);
  return b ? { ...b, tags: ['sample'], body: '<p>Preview article body. Your journal posts written in the admin appear here.</p><h2>A sample section</h2><p>Body copy with <a href="/collections/artificial-plants">links to collections</a>.</p><h2>Another section</h2><p>More preview text.</p>', relatedProducts: [products[2], products[11]].map(card) } : null;
};

export const cities: CityCard[] = [
  { _id: 'ct1', name: 'Mumbai', slug: 'mumbai', state: 'Maharashtra' },
  { _id: 'ct2', name: 'Bengaluru', slug: 'bengaluru', state: 'Karnataka' },
  { _id: 'ct3', name: 'Delhi', slug: 'delhi', state: 'Delhi' },
];
export const city = (slug: string): CityFull | null => {
  const c = cities.find((x) => x.slug === slug);
  return c ? {
    ...c, h1: `Home Decor & Artificial Plants in ${c.name}`, intro: `Preview intro for ${c.name}. Live city pages carry genuinely local content and real delivery times before they are published.`,
    delivery: { minDays: 2, maxDays: 4, codAvailable: true },
    sections: [{ heading: `Styling ${c.name} homes`, body: '<p>Preview local section.</p>' }, { heading: 'Delivery & care', body: '<p>Preview local section.</p>' }, { heading: 'Neighbourhoods we deliver to', body: '<p>Preview local section.</p>' }],
    banner: menu[0].image,
    featuredCategories: menu.slice(0, 4).map(({ _id, name, slug, image }) => ({ _id, name, slug, image, products: products.filter((p) => p.category?.slug === slug).slice(0, 4).map(card) })),
    featuredProducts: products.slice(0, 4).map(card),
  } : null;
};

export const footerPages = [{ title: 'Our Story', slug: 'about' }, { title: 'Shipping Policy', slug: 'shipping-policy' }, { title: 'Returns & Refunds', slug: 'returns-policy' }, { title: 'Privacy Policy', slug: 'privacy-policy' }, { title: 'Terms of Service', slug: 'terms' }];
export const page = (slug: string): ContentPage | null => {
  const f = footerPages.find((p) => p.slug === slug);
  return f ? { _id: slug, title: f.title, slug, intro: 'Preview page — write the real text in Admin → Pages.', body: '<h2>Sample heading</h2><p>Preview body copy.</p>' } : null;
};
