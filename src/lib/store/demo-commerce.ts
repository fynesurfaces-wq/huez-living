/** Preview-only pricing over the sample catalogue (STORE_DEMO=1). Uses the real pricing engine. */
import { z } from 'zod';
import { priceCart, type PricingProduct } from '@/lib/commerce/pricing';
import { product, settings } from './demo';

const ALL = ['terracotta-ribbed-vase-large', 'artificial-fiddle-leaf-fig-5-ft', 'hanging-boston-fern-grass', 'boucl-cushion-cover-ivory', 'brass-taper-candle-holders-set-of-3', 'ceramic-oval-tray-bone', 'artificial-monstera-in-brass-pot', 'natural-pampas-grass-bunch', 'washed-linen-throw-sand', 'sage-ceramic-table-lamp', 'artificial-olive-tree-4-ft', 'ivy-creeper-wall-garland', 'velvet-cushion-cover-sage'];

const loose = z.object({ lines: z.array(z.object({ productId: z.string().max(40), variantId: z.string().max(40).optional(), qty: z.coerce.number() })).max(50), couponCode: z.string().max(30).optional(), method: z.enum(['cashfree', 'cod']).optional() });

export function demoQuote(raw: unknown) {
  const b = loose.parse(raw);
  const products = ALL.map((s) => product(s)).filter(Boolean).map((p) => ({ ...p!, isActive: true, gstRate: 18 })) as unknown as PricingProduct[];
  const coupon = b.couponCode === 'WELCOME10' ? { code: 'WELCOME10', type: 'percent' as const, value: 10, isActive: true } : null;
  return priceCart(b.lines, products, settings, { coupon, couponCode: b.couponCode, method: b.method });
}
