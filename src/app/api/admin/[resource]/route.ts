import type { NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { ApiError, body, escapeRegex, listParams, ok, pagination, requireStaff, route } from '@/lib/api';
import { audit } from '@/lib/security';
import { RESERVED_SLUGS, RESOURCES, cityReadiness, uniqueSlug } from '@/lib/resources';

export const dynamic = 'force-dynamic';

type Ctx = { resource: string };

function resourceOf(name: string) {
  if (!Object.hasOwn(RESOURCES, name)) throw new ApiError(404, 'Unknown resource', 'NOT_FOUND');
  return RESOURCES[name];
}

// GET /api/admin/:resource?page&limit&sort&q&<filters>
export const GET = route<Ctx>(async (req: NextRequest, { params }) => {
  const r = resourceOf(params.resource);
  await requireStaff(r.read);
  const { page, limit, skip, sort, q, sp } = listParams(req, r.sortable, r.defaultSort);
  const filter = { ...(r.filters?.(sp) ?? {}), ...(q && { $or: r.searchFields.map((f) => ({ [f]: new RegExp(escapeRegex(q), 'i') })) }) };
  let query = r.model.find(filter).sort(sort).skip(skip).limit(limit);
  if (r.listSelect) query = query.select(r.listSelect);
  if (r.populate) query = query.populate(r.populate as never);
  const [items, total] = await Promise.all([query.lean(), r.model.countDocuments(filter)]);
  return Response.json({ data: items, pagination: pagination(page, limit, total) });
});

// POST /api/admin/:resource
export const POST = route<Ctx>(async (req: NextRequest, { params }) => {
  const r = resourceOf(params.resource);
  if (!r.create || !r.write) throw new ApiError(405, 'Records of this type cannot be created here', 'METHOD_NOT_ALLOWED');
  const staff = await requireStaff(r.write);
  let data = (await body(req, r.create)) as Record<string, unknown>;
  if (r.slugFrom) data.slug = await uniqueSlug(r, (data.slug as string) || (data[r.slugFrom] as string));
  if (params.resource === 'pages' && RESERVED_SLUGS.includes(data.slug as string)) data.slug = await uniqueSlug(r, `${data.slug}-page`);
  if (r.prepare) data = r.prepare(data);
  if (params.resource === 'cities' && data.isActive && !cityReadiness(data).ready) data.isActive = false; // created as draft until complete
  const doc = await r.model.create(data);
  revalidateTag(`store:${params.resource}`, { expire: 0 });
  await audit(req, `${params.resource}.create`, { actor: staff.name, actorId: staff.id, target: String(doc._id) });
  return ok(doc, { status: 201 });
});
