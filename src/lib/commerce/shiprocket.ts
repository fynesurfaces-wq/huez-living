import 'server-only';
import { Kv } from '@/models';

/**
 * Shiprocket (apiv2.shiprocket.in/v1/external). Use a dedicated "API user"
 * created in Shiprocket → Settings → API. The login token is cached in the
 * database and refreshed automatically, so every serverless instance shares it.
 */
const BASE = 'https://apiv2.shiprocket.in/v1/external';
export const shiprocketConfigured = () => !!(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD && process.env.SHIPROCKET_PICKUP_PINCODE);

async function token(force = false): Promise<string> {
  if (!force) {
    const c = await Kv.findById('shiprocket_token').lean();
    if (c?.value && c.expiresAt && c.expiresAt.getTime() > Date.now()) return c.value;
  }
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: process.env.SHIPROCKET_EMAIL, password: process.env.SHIPROCKET_PASSWORD }),
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.token) throw new Error(`Shiprocket login failed (${res.status})`);
  // Tokens last several days; refresh well before expiry.
  await Kv.updateOne({ _id: 'shiprocket_token' }, { value: json.token, expiresAt: new Date(Date.now() + 20 * 3600_000) }, { upsert: true });
  return json.token;
}

async function sr<T>(path: string, init: { method?: string; body?: unknown } = {}, retried = false): Promise<T> {
  if (!shiprocketConfigured()) throw new Error('Shiprocket is not configured');
  const res = await fetch(`${BASE}${path}`, {
    method: init.method ?? 'GET',
    headers: { Authorization: `Bearer ${await token(retried)}`, 'Content-Type': 'application/json' },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  });
  if (res.status === 401 && !retried) return sr<T>(path, init, true);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Shiprocket ${res.status}: ${json?.message ?? 'request failed'}`);
  return json as T;
}

export interface Serviceability { serviceable: boolean; codAvailable: boolean; minDays?: number; maxDays?: number; etd?: string; courier?: string }

/** Delivery estimate for a pincode. Cached for 12h per pincode+COD+weight band. */
export async function checkPincode(pincode: string, opts: { cod?: boolean; weightKg?: number } = {}): Promise<Serviceability> {
  const weight = Math.max(0.5, Math.ceil((opts.weightKg ?? 0.5) * 2) / 2);
  const key = `pin:${pincode}:${opts.cod ? 1 : 0}:${weight}`;
  const cached = await Kv.findById(key).lean();
  if (cached?.value && cached.expiresAt && cached.expiresAt.getTime() > Date.now()) return JSON.parse(cached.value);

  const q = new URLSearchParams({ pickup_postcode: process.env.SHIPROCKET_PICKUP_PINCODE!, delivery_postcode: pincode, weight: String(weight), cod: opts.cod ? '1' : '0' });
  let out: Serviceability = { serviceable: false, codAvailable: false };
  try {
    const r = await sr<{ status?: number; data?: { available_courier_companies?: { courier_name: string; estimated_delivery_days?: string | number; etd?: string; cod?: number; rating?: number }[] } }>(`/courier/serviceability/?${q}`);
    const list = r.data?.available_courier_companies ?? [];
    if (list.length) {
      const days = list.map((c) => Number(c.estimated_delivery_days)).filter((n) => Number.isFinite(n) && n > 0);
      const best = [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0];
      out = { serviceable: true, codAvailable: list.some((c) => c.cod === 1), minDays: days.length ? Math.min(...days) : undefined, maxDays: days.length ? Math.max(...days) : undefined, etd: best.etd, courier: best.courier_name };
    }
  } catch (e) {
    const msg = (e as Error).message;
    if (!/404|422/.test(msg)) throw e; // 404/422 = not serviceable
  }
  await Kv.updateOne({ _id: key }, { value: JSON.stringify(out), expiresAt: new Date(Date.now() + 12 * 3600_000) }, { upsert: true });
  return out;
}

interface ShipOrder {
  orderNumber: number;
  createdAt: Date;
  paymentMethod: 'cod' | 'cashfree';
  total: number;
  subtotal: number;
  discount: number;
  shippingFee: number;
  address: { name: string; phone: string; line1: string; line2?: string; landmark?: string; city: string; state: string; pincode: string };
  email: string;
  items: { name: string; sku: string; qty: number; price: number; hsn?: string }[];
  weightKg: number;
  dims: { l: number; w: number; h: number };
}

const istDate = (d: Date) => new Date(d.getTime() + 330 * 60_000).toISOString().slice(0, 16).replace('T', ' ');

/** Create the Shiprocket order, assign the courier (AWB) and request pickup. */
export async function createShipment(o: ShipOrder) {
  const [first, ...rest] = o.address.name.trim().split(/\s+/);
  const created = await sr<{ order_id: number; shipment_id: number; status?: string }>('/orders/create/adhoc', {
    method: 'POST',
    body: {
      order_id: `HZ${o.orderNumber}`,
      order_date: istDate(o.createdAt),
      pickup_location: process.env.SHIPROCKET_PICKUP_LOCATION || 'Primary',
      billing_customer_name: first,
      billing_last_name: rest.join(' ') || '.',
      billing_address: o.address.line1,
      billing_address_2: [o.address.line2, o.address.landmark].filter(Boolean).join(', '),
      billing_city: o.address.city,
      billing_pincode: o.address.pincode,
      billing_state: o.address.state,
      billing_country: 'India',
      billing_email: o.email,
      billing_phone: o.address.phone,
      shipping_is_billing: true,
      order_items: o.items.map((i) => ({ name: i.name.slice(0, 100), sku: i.sku, units: i.qty, selling_price: i.price, ...(i.hsn && { hsn: i.hsn }) })),
      payment_method: o.paymentMethod === 'cod' ? 'COD' : 'Prepaid',
      shipping_charges: o.shippingFee,
      total_discount: o.discount,
      sub_total: o.paymentMethod === 'cod' ? o.total : o.subtotal,
      length: o.dims.l,
      breadth: o.dims.w,
      height: o.dims.h,
      weight: Math.max(0.1, Number(o.weightKg.toFixed(2))),
    },
  });
  let awb: string | undefined;
  let courier: string | undefined;
  try {
    const a = await sr<{ response?: { data?: { awb_code?: string; courier_name?: string } } }>('/courier/assign/awb', { method: 'POST', body: { shipment_id: created.shipment_id } });
    awb = a.response?.data?.awb_code || undefined;
    courier = a.response?.data?.courier_name || undefined;
    if (awb) await sr('/courier/generate/pickup', { method: 'POST', body: { shipment_id: [created.shipment_id] } }).catch((e) => console.warn('[shiprocket] pickup request failed', e));
  } catch (e) {
    console.warn('[shiprocket] AWB assignment failed — assign it in the Shiprocket panel', e);
  }
  return {
    shiprocketOrderId: String(created.order_id),
    shipmentId: String(created.shipment_id),
    awb,
    courier,
    trackingUrl: awb ? `https://shiprocket.co/tracking/${encodeURIComponent(awb)}` : undefined,
  };
}

/** Shiprocket tracking status → our order status (only forward moves are applied). */
export function mapTrackingStatus(s: string): 'Shipped' | 'Out for delivery' | 'Delivered' | 'Returned' | null {
  const t = s.toUpperCase();
  if (t.includes('RTO DELIVERED') || t.includes('RTO_DELIVERED')) return 'Returned';
  if (t.includes('RTO')) return null; // return in progress — leave for staff
  if (t === 'DELIVERED') return 'Delivered';
  if (t.includes('OUT FOR DELIVERY')) return 'Out for delivery';
  if (['PICKED UP', 'SHIPPED', 'IN TRANSIT', 'REACHED AT DESTINATION HUB'].some((k) => t.includes(k))) return 'Shipped';
  return null;
}
