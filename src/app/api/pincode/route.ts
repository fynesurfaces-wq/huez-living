import { ApiError, ok, route } from '@/lib/api';
import { limitByIp } from '@/lib/security';
import { checkPincode, shiprocketConfigured } from '@/lib/commerce/shiprocket';
import { Setting } from '@/models';
import { DEMO } from '@/lib/store/data';

export const dynamic = 'force-dynamic';

/** GET /api/pincode?pin=400050&cod=1 → delivery estimate for the product page & checkout. */
const demo = async (req: Request) => {
  const pin = new URL(req.url).searchParams.get('pin') ?? '';
  if (!/^[1-9]\d{5}$/.test(pin)) return Response.json({ error: { code: 'INVALID_PINCODE', message: 'Enter a valid 6-digit pincode' } }, { status: 422 });
  return Response.json({ data: { serviceable: true, codAvailable: true, minDays: 3, maxDays: 5, estimated: true } });
};

export const GET = DEMO ? demo : route(async (req) => {
  const sp = req.nextUrl.searchParams;
  const pin = sp.get('pin') ?? '';
  if (!/^[1-9]\d{5}$/.test(pin)) throw new ApiError(422, 'Enter a valid 6-digit pincode', 'INVALID_PINCODE');
  const s = await Setting.getStore();
  if (!shiprocketConfigured()) return ok({ serviceable: true, codAvailable: !!s.cod?.enabled, estimated: false });
  const r = await checkPincode(pin, { cod: sp.get('cod') === '1', weightKg: Math.min(30, Number(sp.get('kg')) || 0.5) });
  return ok({ ...r, codAvailable: r.codAvailable && !!s.cod?.enabled, estimated: true });
}, { before: (req) => limitByIp(req, 'pincode', 40, 10 * 60_000) });
