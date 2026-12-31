import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { z, ZodError, type ZodTypeAny } from 'zod';
import sanitizeHtml from 'sanitize-html';
import { connectDB } from './db';
import { SESSION_COOKIE, verifySession } from './session';
import { can, type Permission, type Role } from './permissions';
import { User } from '@/models';
import { ApiError } from './errors';
export { ApiError } from './errors';
export { body } from './request';
import { RateLimitError } from './security';

// ── Errors & responses ────────────────────────────────────

export const ok = (data: unknown, init?: ResponseInit) => NextResponse.json({ data }, init);

export function fail(err: unknown) {
  if (err instanceof RateLimitError) {
    return NextResponse.json({ error: { code: 'RATE_LIMITED', message: err.message } }, { status: 429, headers: { 'Retry-After': String(err.retryAfter) } });
  }
  if (err instanceof ApiError) {
    return NextResponse.json({ error: { code: err.code, message: err.message, details: err.details } }, { status: err.status });
  }
  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'Please check the highlighted fields', details } }, { status: 422 });
  }
  const e = err as { code?: number; keyValue?: Record<string, unknown>; name?: string; message?: string };
  if (e?.code === 11000) {
    const field = Object.keys(e.keyValue || {})[0] || 'field';
    return NextResponse.json({ error: { code: 'DUPLICATE', message: `That ${field} is already in use`, details: [{ field, message: 'Already in use' }] } }, { status: 409 });
  }
  if (e?.name === 'MongooseServerSelectionError' || e?.name === 'MongoNetworkError') {
    console.error('[api] database unreachable:', e.message);
    return NextResponse.json({ error: { code: 'DB_UNAVAILABLE', message: 'The store database is unreachable. Please try again shortly.' } }, { status: 503 });
  }
  if (e?.name === 'CastError') return NextResponse.json({ error: { code: 'INVALID_ID', message: 'Invalid id' } }, { status: 400 });
  console.error('[api]', err);
  return NextResponse.json({ error: { code: 'INTERNAL', message: 'Something went wrong' } }, { status: 500 });
}

// ── Auth guard for admin route handlers ───────────────────
export interface StaffContext {
  id: string;
  name: string;
  role: Role;
}

/** Verifies the session cookie AND the live user record (active + token version) + permission. */
export async function requireStaff(permission?: Permission): Promise<StaffContext> {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) throw new ApiError(401, 'Please sign in', 'UNAUTHENTICATED');
  await connectDB();
  const user = await User.findById(session.sub).select('name role isActive tokenVersion').lean();
  if (!user || !user.isActive || (user.tokenVersion ?? 0) !== session.tv) throw new ApiError(401, 'Session expired — please sign in again', 'SESSION_REVOKED');
  const role = user.role as Role;
  if (permission && !can(role, permission)) throw new ApiError(403, 'You do not have permission to do this', 'FORBIDDEN');
  return { id: String(user._id), name: user.name, role };
}

type Handler<P> = (req: NextRequest, ctx: { params: P }) => Promise<Response>;
/**
 * Wrap a route handler: resolves Next 15's async params, connects the DB and
 * turns thrown errors into JSON (no stack traces ever reach the client).
 */
export function route<P = Record<string, string>>(fn: Handler<P>, opts: { before?: (req: NextRequest) => Promise<void> } = {}) {
  return async (req: NextRequest, ctx: { params: Promise<P> }) => {
    try {
      const params = await ctx.params;
      await opts.before?.(req); // e.g. rate limits — run before any DB work
      await connectDB();
      return await fn(req, { params });
    } catch (err) {
      return fail(err);
    }
  };
}


// ── Lists: pagination / sort / search ─────────────────────
export function listParams(req: NextRequest, sortable: string[], fallback = '-createdAt') {
  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') || '20', 10) || 20));
  const sort: Record<string, 1 | -1> = {};
  for (const raw of (sp.get('sort') || fallback).split(',')) {
    const desc = raw.startsWith('-');
    const key = desc ? raw.slice(1) : raw;
    if (sortable.includes(key)) sort[key] = desc ? -1 : 1;
  }
  if (!Object.keys(sort).length) sort[fallback.replace(/^-/, '')] = fallback.startsWith('-') ? -1 : 1;
  sort._id = -1;
  return { page, limit, skip: (page - 1) * limit, sort, q: (sp.get('q') || '').trim().slice(0, 100), sp };
}

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const searchFilter = (q: string, fields: string[]) => (q ? { $or: fields.map((f) => ({ [f]: new RegExp(escapeRegex(q), 'i') })) } : {});

export const pagination = (page: number, limit: number, total: number) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
  hasNextPage: page * limit < total,
  hasPrevPage: page > 1,
});

// ── Content helpers ───────────────────────────────────────
export const slugify = (s: string) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);

/** Rich text from the admin editor → safe HTML (keeps formatting, drops scripts/handlers). */
export const cleanHtml = (html?: string) =>
  html
    ? sanitizeHtml(html, {
        allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'blockquote', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'a', 'img', 'figure', 'figcaption', 'hr', 'table', 'thead', 'tbody', 'tr', 'th', 'td'],
        allowedAttributes: { a: ['href', 'title', 'target', 'rel'], img: ['src', 'alt', 'width', 'height', 'loading'] },
        allowedSchemes: ['https', 'mailto', 'tel'],
        allowedSchemesByTag: { img: ['https'] },
        allowProtocolRelative: false,
        transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }, true), h1: 'h2' }, // only the page template owns the <h1>
      })
    : html;

export const stripHtml = (html?: string) => (html ? sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, ' ').trim() : '');
