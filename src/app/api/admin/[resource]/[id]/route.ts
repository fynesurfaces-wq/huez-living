import type { NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { ApiError, body, ok, requireStaff, route } from '@/lib/api';
import { audit } from '@/lib/security';
import { RESOURCES, cityReadiness, uniqueSlug } from '@/lib/resources';
import { Category, Product } from '@/models';

export const dynamic = 'force-dynamic';

type Ctx = { resource: string; id: string };

const resourceOf = (name: string) => {
  if (!Object.hasOwn(RESOURCES, name)) throw new ApiError(404, 'Unknown resource', 'NOT_FOUND');
  return RESOURCES[name];
};

export const GET = route<Ctx>(async (_req, { params }) => {
  const r = resourceOf(params.resource);
  await requireStaff(r.read);
  let q = r.model.findById(params.id);
  if (r.populate) q = q.populate(r.populate as never);
  const doc = await q.lean();
  if (!doc) throw new ApiError(404, 'Not found', 'NOT_FOUND');
  if (params.resource === 'pages' && doc.slug === 'about') throw new ApiError(404, 'Static page', 'NOT_FOUND');
  return ok(doc);
});

export const PATCH = route<Ctx>(async (req: NextRequest, { params }) => {
  const r = resourceOf(params.resource);
  if (!r.update || !r.write) throw new ApiError(405, 'Records of this type cannot be edited here', 'METHOD_NOT_ALLOWED');
  const staff = await requireStaff(r.write);
  const doc = await r.model.findById(params.id);
  if (!doc) throw new ApiError(404, 'Not found', 'NOT_FOUND');
  if (params.resource === 'pages' && doc.slug === 'about') throw new ApiError(404, 'Static page', 'NOT_FOUND');
  let data = (await body(req, r.update)) as Record<string, unknown>;

  // Leads: append a note instead of overwriting the notes array
  if (params.resource === 'leads' && typeof data.note === 'string') {
    doc.notes.push({ text: data.note, by: staff.name, at: new Date() });
    delete data.note;
  }
  // Slugs stay stable on rename (SEO); only an explicit new slug changes it.
  if (r.slugFrom && typeof data.slug === 'string' && data.slug !== doc.slug) data.slug = await uniqueSlug(r, data.slug, params.id);
  if (r.prepare) data = r.prepare({ ...data, ...(params.resource === 'blogs' && !('publishedAt' in data) && { publishedAt: doc.publishedAt }) });
  doc.set(data);
  if (params.resource === 'cities' && doc.isActive) {
    const r = cityReadiness(doc);
    if (!r.ready) throw new ApiError(422, 'This city page needs more local content before it can go live', 'CITY_NOT_READY', r.checks.filter((c) => !c.ok).map((c) => ({ field: 'isActive', message: c.label })));
  }
  await doc.save();
  if (params.resource === 'products') {
    const flags = ['isFeatured', 'isNewArrival', 'isBestSeller', 'isMostSold'] as const;
    const requested = flags.filter((flag) => typeof data[flag] === 'boolean');
    if (requested.length) {
      const saved = await Product.findById(params.id).select(flags.join(' ')).lean();
      if (!saved || requested.some((flag) => Boolean(saved[flag]) !== data[flag])) {
        throw new ApiError(500, 'Homepage selection could not be saved. Please retry after restarting the server.', 'PRODUCT_SELECTION_SAVE_FAILED');
      }
    }
  }
  revalidateTag(`store:${params.resource}`, { expire: 0 });
  await audit(req, `${params.resource}.update`, { actor: staff.name, actorId: staff.id, target: params.id, meta: { fields: Object.keys(data) } });
  return ok(doc);
});

export const DELETE = route<Ctx>(async (req, { params }) => {
  const r = resourceOf(params.resource);
  if (!r.remove) throw new ApiError(405, 'Records of this type cannot be deleted', 'METHOD_NOT_ALLOWED');
  const staff = await requireStaff(r.remove);
  if (params.resource === 'pages' && await r.model.exists({ _id: params.id, slug: 'about' })) throw new ApiError(404, 'Static page', 'NOT_FOUND');
  if (params.resource === 'categories') {
    const [products, children] = await Promise.all([Product.countDocuments({ category: params.id }), Category.countDocuments({ parent: params.id })]);
    if (products || children) throw new ApiError(409, `This category still has ${products} product(s) and ${children} sub-categor${children === 1 ? 'y' : 'ies'}. Move them first.`, 'NOT_EMPTY');
  }
  const doc = await r.model.findByIdAndDelete(params.id);
  if (!doc) throw new ApiError(404, 'Not found', 'NOT_FOUND');
  revalidateTag(`store:${params.resource}`, { expire: 0 });
  await audit(req, `${params.resource}.delete`, { actor: staff.name, actorId: staff.id, target: params.id });
  return ok({ deleted: true });
});
