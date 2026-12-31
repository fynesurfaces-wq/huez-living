import { z } from 'zod';
import { revalidateTag } from 'next/cache';
import { body, ok, requireStaff, route } from '@/lib/api';
import { P } from '@/lib/permissions';
import { audit } from '@/lib/security';
import { Setting } from '@/models';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  await requireStaff(P.SETTINGS_READ);
  return ok(await Setting.getStore());
});

const img = z.object({ url: z.string().url(), fileId: z.string().optional(), alt: z.string().max(160).optional() });
const schema = z.object({
  storeName: z.string().min(2).max(60),
  tagline: z.string().max(120),
  logo: img.nullable(),
  announcement: z.string().max(160),
  contact: z.object({ email: z.string().email().or(z.literal('')), phone: z.string().max(20), whatsapp: z.string().max(20), address: z.string().max(300) }).partial(),
  legalName: z.string().max(120),
  gstin: z.string().regex(/^([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z])?$/i, 'Invalid GSTIN'),
  social: z.object({ instagram: z.string().url().or(z.literal('')), facebook: z.string().url().or(z.literal('')), pinterest: z.string().url().or(z.literal('')), youtube: z.string().url().or(z.literal('')) }).partial(),
  shipping: z.object({ flatRate: z.coerce.number().min(0), freeAbove: z.coerce.number().min(0) }).partial(),
  cod: z.object({ enabled: z.boolean(), fee: z.coerce.number().min(0), maxOrder: z.coerce.number().min(0) }).partial(),
  tax: z.object({ pricesIncludeTax: z.boolean(), defaultRate: z.coerce.number().min(0).max(28) }).partial(),
  returns: z.object({ windowDays: z.coerce.number().int().min(0).max(60) }).partial(),
  seo: z.object({ title: z.string().max(70), description: z.string().max(170) }).partial(),
}).partial();

export const PATCH = route(async (req) => {
  const staff = await requireStaff(P.SETTINGS_WRITE);
  const data = await body(req, schema);
  const s = await Setting.getStore();
  for (const [k, v] of Object.entries(data)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && k !== 'logo') {
      for (const [k2, v2] of Object.entries(v)) s.set(`${k}.${k2}`, v2);
    } else s.set(k, v);
  }
  await s.save();
  revalidateTag('store:settings', { expire: 0 });
  await audit(req, 'settings.update', { actor: staff.name, actorId: staff.id, meta: { fields: Object.keys(data) } });
  return ok(s);
});
