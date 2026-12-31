import type { Faq, ProductFull, StoreSettings } from './types';
import { formatINR } from '@/lib/utils';

/**
 * 12 FAQs for a product built only from its real data + store settings.
 * Used when staff haven't written custom FAQs for that product in Admin → FAQs.
 */
export function productFaqs(p: ProductFull, s: StoreSettings): Faq[] {
  const n = p.name;
  const attr = (re: RegExp) => p.attributes.find((a) => re.test(a.name))?.value;
  const material = attr(/material|fabric|made/i);
  const care = attr(/care|clean|wash/i);
  const size = attr(/size|height|dimension/i);
  const dims = p.dimensionsCm && [p.dimensionsCm.l, p.dimensionsCm.w, p.dimensionsCm.h].some(Boolean) ? `${[p.dimensionsCm.l, p.dimensionsCm.w, p.dimensionsCm.h].filter(Boolean).join(' × ')} cm` : null;
  const stock = p.variants.length ? p.variants.reduce((x, v) => x + v.stock, 0) : p.stock;
  const out: Faq[] = [];
  const add = (q: string, a?: string | null | false) => { if (a) out.push({ q, a }); };

  add(`What is the ${n} made of?`, material ? `The ${n} is made of ${material}.` : null);
  add(`What size is the ${n}?`, size || dims ? `${size ? `Size: ${size}.` : ''}${dims ? ` Dimensions: ${dims}.` : ''}`.trim() : null);
  add(`Which options are available for the ${n}?`, p.variants.length ? `You can choose ${p.variants.map((v) => `${v.name} (${formatINR(v.price)}${v.stock ? '' : ', sold out'})`).join(', ')}.` : null);
  add(`How do I care for the ${n}?`, care ? `${care}.`.replace(/\.\.$/, '.') : null);
  add(`What makes the ${n} special?`, p.highlights.length ? p.highlights.slice(0, 3).join('. ') + '.' : null);
  add(`How much does the ${n} weigh?`, p.weightGrams ? `About ${p.weightGrams >= 1000 ? `${(p.weightGrams / 1000).toFixed(1)} kg` : `${p.weightGrams} g`}.` : null);
  add(`Is the ${n} in stock?`, stock > 0 ? (stock <= 5 ? 'Yes, but stock is limited right now.' : 'Yes, it is in stock and ready to ship.') : 'It is sold out at the moment. Check back soon — popular pieces are restocked regularly.');
  add(`How much does it cost to ship the ${n}?`, s.shipping?.freeAbove ? `Shipping is free on orders of ${formatINR(s.shipping.freeAbove)} or more${s.shipping.flatRate ? `; otherwise ${formatINR(s.shipping.flatRate)} per order` : ''}.` : s.shipping?.flatRate ? `A flat ${formatINR(s.shipping.flatRate)} per order.` : 'Shipping is free.');
  add(`Can I pay cash on delivery for the ${n}?`, s.cod?.enabled ? `Yes, where the courier for your pincode supports it${s.cod.maxOrder ? `, on orders up to ${formatINR(s.cod.maxOrder)}` : ''}${s.cod.fee ? ` (${formatINR(s.cod.fee)} fee)` : ''}.` : 'We currently accept online payments only — UPI, cards, net banking and wallets.');
  add(`How fast will the ${n} be delivered?`, 'Enter your pincode in "Check delivery" above to see the estimated delivery time for your address.');
  add(`Can I return the ${n}?`, s.returns?.windowDays ? `Yes, within ${s.returns.windowDays} days of delivery, unused and in its original packaging.` : 'Contact us if it arrives damaged or incorrect and we will make it right.');
  add(`Does the price of the ${n} include GST?`, `Yes. The price shown includes GST${p.gstRate ? ` at ${p.gstRate}%` : ''}.`);
  add(`Can I buy the ${n} as a gift?`, `Yes — enter the recipient's address at checkout and we'll deliver the ${n} directly to them.`);
  add(`Can I order the ${n} in bulk?`, 'Yes. For larger quantities, send us a bulk enquiry from the contact page.');
  add(`Is the ${n} sold by ${s.storeName}?`, `Yes, the ${n} is sold and shipped by ${s.storeName}.`);
  return out.slice(0, 12);
}
