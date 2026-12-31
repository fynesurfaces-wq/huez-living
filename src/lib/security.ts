import 'server-only';
import type { NextRequest } from 'next/server';
import { Audit } from '@/models';

/**
 * Client IP. On Vercel `x-real-ip` and `x-forwarded-for` are written by the platform
 * edge (any client-sent value is overwritten), so they can be trusted there.
 */
export function clientIp(req: NextRequest) {
  return req.headers.get('x-real-ip')?.trim() || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

export class RateLimitError extends Error {
  constructor(public retryAfter: number) {
    super('Too many attempts. Please wait a few minutes and try again.');
  }
}

// ── Rate limiting ─────────────────────────────────────────
// Upstash Redis (set UPSTASH_REDIS_REST_URL + TOKEN) is shared by every Vercel
// instance, so limits hold across the fleet. Without it we fall back to a
// per-instance memory window — fine for dev, weaker in production.
const mem = new Map<string, { count: number; reset: number }>();

async function hitUpstash(key: string, windowMs: number): Promise<{ count: number; ttl: number } | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  try {
    const res = await fetch(`${url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([['INCR', key], ['PEXPIRE', key, String(windowMs), 'NX'], ['PTTL', key]]),
      cache: 'no-store',
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return null;
    const [[, count], , [, ttl]] = (await res.json()).map((r: { result: number }) => [null, r.result]);
    return { count: Number(count), ttl: Number(ttl) };
  } catch {
    return null; // fail open to memory limiter rather than blocking the store
  }
}

/** Throws RateLimitError when `limit` hits within `windowMs` for this bucket. */
export async function rateLimit(bucket: string, limit: number, windowMs: number) {
  const key = `rl:${bucket}`;
  const remote = await hitUpstash(key, windowMs);
  if (remote) {
    if (remote.count > limit) throw new RateLimitError(Math.ceil(Math.max(remote.ttl, 1000) / 1000));
    return;
  }
  const now = Date.now();
  if (mem.size > 50_000) for (const [k, v] of mem) if (v.reset < now) mem.delete(k); // bound memory
  const b = mem.get(key);
  if (!b || b.reset < now) {
    mem.set(key, { count: 1, reset: now + windowMs });
    return;
  }
  b.count += 1;
  if (b.count > limit) throw new RateLimitError(Math.ceil((b.reset - now) / 1000));
}

/** Convenience: limit per client IP. */
export const limitByIp = (req: NextRequest, name: string, limit: number, windowMs: number) => rateLimit(`${name}:${clientIp(req)}`, limit, windowMs);

// ── Audit trail ───────────────────────────────────────────
export async function audit(req: NextRequest | null, action: string, opts: { actor?: string; actorId?: string; target?: string; meta?: Record<string, unknown> } = {}) {
  try {
    await Audit.create({
      action,
      actor: opts.actor ?? 'anonymous',
      actorId: opts.actorId,
      target: opts.target,
      meta: opts.meta,
      ip: req ? clientIp(req) : undefined,
      userAgent: req?.headers.get('user-agent')?.slice(0, 300),
    });
  } catch (e) {
    console.error('[audit] failed', e); // never break the request because logging failed
  }
}
