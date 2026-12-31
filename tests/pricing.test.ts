import { test } from 'node:test';
import assert from 'node:assert/strict';
import { priceCart, type PricingProduct } from '../src/lib/commerce/pricing';

const S = { shipping: { flatRate: 99, freeAbove: 1999 }, cod: { enabled: true, fee: 49, maxOrder: 5000 }, tax: { defaultRate: 18 } };
const P: PricingProduct[] = [
  { _id: 'a', name: 'Vase', slug: 'vase', sku: 'V1', price: 1000, stock: 3, isActive: true, gstRate: 12 },
  { _id: 'b', name: 'Fig', slug: 'fig', sku: 'F', price: 0, stock: 0, isActive: true, variants: [{ _id: 'v4', name: '4 ft', sku: 'F4', price: 5299, stock: 2 }, { _id: 'v6', name: '6 ft', sku: 'F6', price: 7899, stock: 0 }] },
  { _id: 'c', name: 'Hidden', slug: 'h', sku: 'H', price: 10, stock: 9, isActive: false },
];

test('client-sent prices are ignored', () => assert.equal(priceCart([{ productId: 'a', qty: 1, price: 1 } as never], P, S).subtotal, 1000));
test('flat shipping below threshold', () => { const r = priceCart([{ productId: 'a', qty: 1 }], P, S); assert.equal(r.shippingFee, 99); assert.equal(r.total, 1099); });
test('quantity capped at stock', () => { const r = priceCart([{ productId: 'a', qty: 9 }], P, S); assert.equal(r.lines[0].qty, 3); assert.equal(r.issues[0].problem, 'reduced'); });
test('inactive, unknown and sold-out lines rejected', () => assert.equal(priceCart([{ productId: 'c', qty: 1 }, { productId: 'zz', qty: 1 }, { productId: 'b', variantId: 'v6', qty: 1 }, { productId: 'b', qty: 1 }], P, S).lines.length, 0));
test('bad quantities sanitised', () => assert.equal(priceCart([{ productId: 'a', qty: -5 }, { productId: 'a', qty: 1.9 }], P, S).lines[0].qty, 1));
test('percent coupon capped; free shipping judged after discount', () => { const r = priceCart([{ productId: 'a', qty: 2 }], P, S, { couponCode: 'X', coupon: { code: 'X', type: 'percent', value: 10, maxDiscount: 150, isActive: true } }); assert.equal(r.discount, 150); assert.equal(r.total, 1949); });
test('expired and used-up coupons refused', () => {
  assert.match(priceCart([{ productId: 'a', qty: 1 }], P, S, { couponCode: 'X', coupon: { code: 'X', type: 'fixed', value: 100, endsAt: '2020-01-01', isActive: true } }).couponError!, /expired/);
  assert.match(priceCart([{ productId: 'a', qty: 1 }], P, S, { couponCode: 'X', coupon: { code: 'X', type: 'fixed', value: 100, usageLimit: 5, usedCount: 5, isActive: true } }).couponError!, /fully used/);
});
test('discount never exceeds subtotal', () => assert.equal(priceCart([{ productId: 'a', qty: 1 }], P, S, { couponCode: 'X', coupon: { code: 'X', type: 'fixed', value: 99999, isActive: true } }).discount, 1000));
test('COD fee and max-order rule', () => {
  assert.equal(priceCart([{ productId: 'a', qty: 1 }], P, S, { method: 'cod' }).total, 1148);
  assert.equal(priceCart([{ productId: 'b', variantId: 'v4', qty: 1 }], P, S, { method: 'cod' }).codAllowed, false);
});
test('inclusive GST backed out', () => assert.equal(priceCart([{ productId: 'a', qty: 1 }], P, S).tax, 107.14));
