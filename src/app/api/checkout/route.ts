import { body, ok, route, ApiError } from '@/lib/api';
import { audit, limitByIp } from '@/lib/security';
import { checkoutSchema } from '@/lib/commerce/checkout-schema';
import { placeOrder } from '@/lib/commerce/orders';
import { DEMO } from '@/lib/store/data';

export const dynamic = 'force-dynamic';

/** Place an order. Prices are recomputed on the server; stock and coupons are reserved atomically. */
const demo = async () => Response.json({ error: { code: 'DEMO_MODE', message: 'This is a preview with sample products — orders are switched off.' } }, { status: 503 });

export const POST = DEMO ? demo : route(async (req) => {
  const b = await body(req, checkoutSchema);
  if (b.website) throw new ApiError(400, 'Invalid request', 'BOT');
  const result = await placeOrder({ lines: b.lines, couponCode: b.couponCode, method: b.method, customer: b.customer, address: b.address, note: b.note });
  await audit(req, 'checkout.order', { actor: b.customer.email, target: String(result.orderNumber), meta: { method: b.method } });
  return ok(result, { status: 201 });
}, { before: (req) => limitByIp(req, 'checkout', 10, 10 * 60_000) });
