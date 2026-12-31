import { getCatalog } from '@/lib/store/catalog';
import { getSettings } from '@/lib/store/data';
import { abs } from '@/lib/store/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 3600;

/** llms.txt — a plain-text map of the store for AI assistants and answer engines. Generated from live data only. */
export async function GET() {
  const [s, c] = await Promise.all([getSettings(), getCatalog()]);
  const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;
  const facts = [
    'Ships across India; prices are in INR and include GST.',
    s.shipping?.freeAbove ? `Free shipping on orders of ${inr(s.shipping.freeAbove)} or more${s.shipping.flatRate ? `; otherwise ${inr(s.shipping.flatRate)} per order` : ''}.` : s.shipping?.flatRate ? `Shipping: ${inr(s.shipping.flatRate)} per order.` : 'Free shipping on all orders.',
    s.cod?.enabled ? `Cash on delivery available${s.cod.maxOrder ? ` on orders up to ${inr(s.cod.maxOrder)}` : ''}${s.cod.fee ? ` (${inr(s.cod.fee)} fee)` : ''}.` : null,
    'Online payments: UPI, cards, net banking and wallets via Cashfree.',
    s.returns?.windowDays ? `Returns accepted within ${s.returns.windowDays} days of delivery.` : null,
    s.contact?.email ? `Contact: ${s.contact.email}${s.contact.phone ? `, ${s.contact.phone}` : ''}.` : null,
  ].filter(Boolean);
  const lines = [
    `# ${s.storeName}`,
    '',
    `> ${s.seo?.description || `${s.storeName} is an Indian online store for curated home decor, artificial plants, hanging grasses, cushions and throws.`}`,
    '',
    ...facts.map((f) => `- ${f}`),
    '',
    '## Collections',
    ...c.categories.map((x) => `- [${x.name}](${abs(`/collections/${x.slug}`)})`),
    '',
    ...(c.products.length ? ['## Products', ...c.products.slice(0, 200).map((p) => `- [${p.name}](${abs(`/products/${p.slug}`)}): ${inr(p.variants?.length ? Math.min(...p.variants.map((v) => v.price)) : p.price)}${p.shortDescription ? ` — ${p.shortDescription.replace(/\s+/g, ' ').slice(0, 160)}` : ''}`), ''] : []),
    ...(c.blogs.length ? ['## Journal', ...c.blogs.map((b) => `- [${b.title}](${abs(`/journal/${b.slug}`)})`), ''] : []),
    ...(c.cities.length ? ['## Delivery by city', ...c.cities.map((x) => `- [Home decor in ${x.name}](${abs(`/home-decor/${x.slug}`)})`), ''] : []),
    '## Policies & help',
    ...c.pages.map((p) => `- [${p.title}](${abs(`/${p.slug}`)})`),
    `- [Contact](${abs('/contact')})`,
    `- [Track an order](${abs('/track-order')})`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } });
}
