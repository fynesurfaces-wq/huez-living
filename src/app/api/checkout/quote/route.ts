import { body, ok, route } from '@/lib/api';
import { limitByIp } from '@/lib/security';
import { quoteSchema } from '@/lib/commerce/checkout-schema';
import { quote } from '@/lib/commerce/orders';
import { DEMO } from '@/lib/store/data';
import { demoQuote } from '@/lib/store/demo-commerce';

export const dynamic = 'force-dynamic';

/** Live price check for the checkout page — prices, stock, coupon, shipping, COD. */
export const POST = DEMO
  ? async (req: Request) => Response.json({ data: demoQuote(await req.json()) })
  : route(async (req) => {
      const b = await body(req, quoteSchema);
      return ok(await quote(b.lines, { couponCode: b.couponCode, method: b.method }));
    }, { before: (req) => limitByIp(req, 'quote', 120, 10 * 60_000) });
