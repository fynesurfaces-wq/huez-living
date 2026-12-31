/**
 * The single source of truth for what a customer pays. Pure function — no DB,
 * no network — so it is unit-tested and used identically by the checkout
 * preview and by order placement. Prices from the browser are NEVER used:
 * only product ids, variant ids and quantities come from the client.
 */
export interface CartInput { productId: string; variantId?: string; qty: number }

export interface PricingProduct {
  _id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  stock: number;
  isActive: boolean;
  gstRate?: number;
  weightGrams?: number;
  images?: { url: string }[];
  variants?: { _id: string; name: string; sku: string; price: number; stock: number; image?: { url: string } }[];
}

export interface PricingSettings {
  shipping: { flatRate: number; freeAbove: number };
  cod: { enabled: boolean; fee: number; maxOrder: number };
  tax: { defaultRate: number };
}

export interface PricingCoupon {
  code: string;
  type: 'percent' | 'fixed' | 'free_shipping';
  value: number;
  minOrder?: number;
  maxDiscount?: number | null;
  startsAt?: Date | string | null;
  endsAt?: Date | string | null;
  usageLimit?: number | null;
  usedCount?: number;
  isActive: boolean;
}

export interface PricedLine {
  productId: string;
  variantId?: string;
  slug: string;
  name: string;
  variantName?: string;
  sku: string;
  image?: string;
  price: number;
  qty: number;
  lineTotal: number;
  available: number;
  gstRate: number;
  weightGrams: number;
}

export type LineIssue = { productId: string; variantId?: string; name?: string; problem: 'unavailable' | 'out_of_stock' | 'reduced'; available?: number };

export interface Pricing {
  lines: PricedLine[];
  issues: LineIssue[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  couponError?: string;
  shippingFee: number;
  freeShippingRemaining: number;
  codFee: number;
  codAllowed: boolean;
  codReason?: string;
  tax: number;
  total: number;
  weightGrams: number;
}

export const MAX_QTY_PER_LINE = 20;
export const MAX_LINES = 50;
const r2 = (n: number) => Math.round(n * 100) / 100;

export function couponProblem(c: PricingCoupon | null | undefined, subtotal: number, now = new Date()): string | null {
  if (!c || !c.isActive) return 'This code is not valid';
  if (c.startsAt && new Date(c.startsAt) > now) return 'This code is not active yet';
  if (c.endsAt && new Date(c.endsAt) < now) return 'This code has expired';
  if (c.usageLimit && (c.usedCount ?? 0) >= c.usageLimit) return 'This code has been fully used';
  if (c.minOrder && subtotal < c.minOrder) return `Add items worth ₹${(c.minOrder - subtotal).toLocaleString('en-IN')} more to use this code`;
  return null;
}

export function priceCart(
  input: CartInput[],
  products: PricingProduct[],
  settings: PricingSettings,
  opts: { coupon?: PricingCoupon | null; couponCode?: string; method?: 'cashfree' | 'cod'; now?: Date } = {}
): Pricing {
  const byId = new Map(products.map((p) => [String(p._id), p]));
  const issues: LineIssue[] = [];
  const merged = new Map<string, CartInput>();
  for (const l of input.slice(0, MAX_LINES)) {
    const qty = Math.floor(Number(l.qty));
    if (!Number.isFinite(qty) || qty < 1) continue;
    const k = `${l.productId}:${l.variantId ?? ''}`;
    const prev = merged.get(k);
    merged.set(k, { ...l, qty: Math.min(MAX_QTY_PER_LINE, (prev?.qty ?? 0) + qty) });
  }

  const lines: PricedLine[] = [];
  for (const l of merged.values()) {
    const p = byId.get(l.productId);
    if (!p || !p.isActive) { issues.push({ productId: l.productId, variantId: l.variantId, problem: 'unavailable' }); continue; }
    const hasVariants = (p.variants?.length ?? 0) > 0;
    const v = hasVariants ? p.variants!.find((x) => String(x._id) === l.variantId) : undefined;
    if (hasVariants && !v) { issues.push({ productId: l.productId, variantId: l.variantId, name: p.name, problem: 'unavailable' }); continue; }
    if (!hasVariants && l.variantId) { issues.push({ productId: l.productId, variantId: l.variantId, name: p.name, problem: 'unavailable' }); continue; }
    const available = Math.max(0, v ? v.stock : p.stock);
    if (available === 0) { issues.push({ productId: l.productId, variantId: l.variantId, name: p.name, problem: 'out_of_stock', available: 0 }); continue; }
    const qty = Math.min(l.qty, available);
    if (qty < l.qty) issues.push({ productId: l.productId, variantId: l.variantId, name: p.name, problem: 'reduced', available });
    const price = v ? v.price : p.price;
    lines.push({
      productId: String(p._id), variantId: v ? String(v._id) : undefined, slug: p.slug, name: p.name, variantName: v?.name,
      sku: v?.sku ?? p.sku, image: (v?.image ?? p.images?.[0])?.url, price, qty, lineTotal: r2(price * qty), available,
      gstRate: p.gstRate ?? settings.tax.defaultRate, weightGrams: p.weightGrams ?? 500,
    });
  }

  const subtotal = r2(lines.reduce((n, l) => n + l.lineTotal, 0));

  // Coupon
  let discount = 0;
  let freeShipCoupon = false;
  let couponError: string | undefined;
  let couponCode: string | undefined;
  if (opts.couponCode) {
    const problem = couponProblem(opts.coupon, subtotal, opts.now);
    if (problem) couponError = problem;
    else {
      const c = opts.coupon!;
      couponCode = c.code;
      if (c.type === 'percent') discount = Math.round((subtotal * Math.min(90, c.value)) / 100);
      else if (c.type === 'fixed') discount = Math.round(c.value);
      else freeShipCoupon = true;
      if (c.maxDiscount) discount = Math.min(discount, c.maxDiscount);
      discount = Math.min(discount, subtotal);
    }
  }
  const afterDiscount = r2(subtotal - discount);

  // Shipping (threshold judged on the discounted amount — the customer's actual spend)
  const { flatRate, freeAbove } = settings.shipping;
  const qualifiesFree = freeShipCoupon || (freeAbove > 0 && afterDiscount >= freeAbove);
  const shippingFee = lines.length === 0 || qualifiesFree ? 0 : flatRate;
  const freeShippingRemaining = freeAbove > 0 && !qualifiesFree ? r2(freeAbove - afterDiscount) : 0;

  // COD rules
  let codAllowed = settings.cod.enabled && lines.length > 0;
  let codReason: string | undefined = settings.cod.enabled ? undefined : 'Cash on delivery is not offered right now';
  const preCod = afterDiscount + shippingFee;
  if (codAllowed && settings.cod.maxOrder > 0 && preCod + settings.cod.fee > settings.cod.maxOrder) {
    codAllowed = false;
    codReason = `Cash on delivery is available on orders up to ₹${settings.cod.maxOrder.toLocaleString('en-IN')}`;
  }
  const codFee = opts.method === 'cod' && codAllowed ? settings.cod.fee : 0;

  // GST included in prices: back it out per line after spreading the discount pro-rata
  const tax = r2(lines.reduce((n, l) => {
    const share = subtotal > 0 ? l.lineTotal - (discount * l.lineTotal) / subtotal : 0;
    return n + (share - share / (1 + l.gstRate / 100));
  }, 0));

  const total = r2(afterDiscount + shippingFee + codFee);
  return {
    lines, issues, subtotal, discount, couponCode, couponError, shippingFee, freeShippingRemaining, codFee, codAllowed, codReason, tax, total,
    weightGrams: lines.reduce((n, l) => n + l.weightGrams * l.qty, 0),
  };
}
