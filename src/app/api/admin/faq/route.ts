import { z } from 'zod';
import { revalidateTag } from 'next/cache';
import { ApiError, body, ok, requireStaff, route } from '@/lib/api';
import { P } from '@/lib/permissions';
import { audit } from '@/lib/security';
import { Faq } from '@/models';

export const dynamic = 'force-dynamic';

const keyRe = /^(home|about|contact|shipping-policy|returns-policy|privacy-policy|terms|track-order|blog|collections|cities|search|(category|product|city|blog|page):[a-z0-9-]+)$/;

/** GET /api/admin/faq            → every page key with its FAQ count
 *  GET /api/admin/faq?key=home   → that page's 12 FAQs */
export const GET = route(async (req) => {
  await requireStaff(P.CONTENT_READ);
  const key = req.nextUrl.searchParams.get('key');
  if (!key) {
    const all = await Faq.find().select('pageKey items updatedAt').lean();
    return ok(all.map((f) => ({ pageKey: f.pageKey, count: f.items.length, updatedAt: f.updatedAt })));
  }
  if (!keyRe.test(key)) throw new ApiError(400, 'Invalid page key', 'INVALID_KEY');
  const doc = await Faq.findOne({ pageKey: key }).lean();
  return ok({ pageKey: key, items: doc?.items ?? [] });
});

const schema = z.object({
  pageKey: z.string().regex(keyRe, 'Invalid page key'),
  items: z
    .array(z.object({ q: z.string().trim().min(8, 'Question too short').max(250), a: z.string().trim().min(20, 'Answer too short').max(1500) }))
    .max(12, 'At most 12 FAQs per page')
    .refine((items) => new Set(items.map((i) => i.q.toLowerCase())).size === items.length, 'Each question must be different'),
});

/** PUT — replace a page's FAQs. Duplicate questions across pages are flagged (each page must be unique). */
export const PUT = route(async (req) => {
  const staff = await requireStaff(P.CONTENT_WRITE);
  const { pageKey, items } = await body(req, schema);
  const dupes = await Faq.find({ pageKey: { $ne: pageKey }, 'items.q': { $in: items.map((i) => i.q) } }).select('pageKey items.q').lean();
  const used = dupes.flatMap((d) => d.items.filter((i) => items.some((x) => x.q === i.q)).map((i) => ({ question: i.q, alsoOn: d.pageKey })));
  if (used.length) throw new ApiError(409, 'Some questions are already used on another page. Every page needs its own FAQs.', 'DUPLICATE_FAQ', used);
  const doc = await Faq.findOneAndUpdate({ pageKey }, { pageKey, items }, { upsert: true, returnDocument: 'after', runValidators: true });
  revalidateTag('store:faq', { expire: 0 });
  await audit(req, 'faq.update', { actor: staff.name, actorId: staff.id, target: pageKey });
  return ok(doc);
});
