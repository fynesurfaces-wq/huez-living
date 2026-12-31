import { getCatalog } from '@/lib/store/catalog';
import { getSettings } from '@/lib/store/data';
import { abs } from '@/lib/store/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 3600;

const x = (s: unknown) => String(s ?? '').replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const money = (n: number) => `${n.toFixed(2)} INR`;

/**
 * Google Merchant Center product feed (RSS 2.0 + g: namespace).
 * Add in Merchant Center → Products → Feeds → Scheduled fetch:
 *   https://YOUR-DOMAIN/feeds/google-merchant.xml
 * Each variant is its own item grouped by item_group_id.
 */
export async function GET() {
  const [s, c] = await Promise.all([getSettings(), getCatalog()]);
  const ship = s.shipping?.flatRate ?? 0;
  const items = c.products.flatMap((p) => {
    const base = { title: p.name, description: p.shortDescription || p.name, link: abs(`/products/${p.slug}`), image: p.images[0]?.url, extra: p.images.slice(1, 10).map((i) => i.url), type: p.category?.name };
    const rows = p.variants?.length
      ? p.variants.map((v) => ({ id: v.sku, group: p.sku, title: `${p.name} — ${v.name}`, price: v.price, compare: v.compareAtPrice, stock: v.stock, image: v.image?.url ?? base.image }))
      : [{ id: p.sku, group: undefined as string | undefined, title: p.name, price: p.price, compare: p.compareAtPrice, stock: p.stock, image: base.image }];
    return rows.filter((r) => r.image).map((r) => {
      const onSale = r.compare && r.compare > r.price;
      return `<item>
<g:id>${x(r.id)}</g:id>${r.group ? `\n<g:item_group_id>${x(r.group)}</g:item_group_id>` : ''}
<title>${x(r.title.slice(0, 150))}</title>
<description>${x(base.description.slice(0, 5000))}</description>
<link>${x(base.link)}</link>
<g:image_link>${x(abs(r.image!))}</g:image_link>${base.extra.map((u) => `\n<g:additional_image_link>${x(abs(u))}</g:additional_image_link>`).join('')}
<g:availability>${r.stock > 0 ? 'in_stock' : 'out_of_stock'}</g:availability>
<g:price>${money(onSale ? r.compare! : r.price)}</g:price>${onSale ? `\n<g:sale_price>${money(r.price)}</g:sale_price>` : ''}
<g:condition>new</g:condition>
<g:brand>${x(s.storeName)}</g:brand>
<g:identifier_exists>no</g:identifier_exists>${base.type ? `\n<g:product_type>${x(base.type)}</g:product_type>` : ''}${p.weightGrams ? `\n<g:shipping_weight>${p.weightGrams} g</g:shipping_weight>` : ''}
<g:shipping><g:country>IN</g:country><g:price>${money(s.shipping?.freeAbove && r.price >= s.shipping.freeAbove ? 0 : ship)}</g:price></g:shipping>
</item>`;
    });
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>${x(s.storeName)}</title>
<link>${x(abs('/'))}</link>
<description>${x(s.seo?.description || `${s.storeName} product feed`)}</description>
${items.join('\n')}
</channel>
</rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } });
}
