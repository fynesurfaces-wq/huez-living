import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, verifySession } from '@/lib/session';
import { can, requiredFor } from '@/lib/permissions';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF guard: a state-changing API call must come from this site.
 * Browsers always send Origin (or Sec-Fetch-Site) on cross-site POSTs, so a
 * forged form on another website is rejected before it touches any handler.
 * Server-to-server webhooks (Cashfree, Shiprocket) are exempt — they are
 * verified by signature inside their own handlers.
 */
function isCrossSite(req: NextRequest, strict: boolean) {
  const origin = req.headers.get('origin');
  const allowed = new Set([req.nextUrl.origin]);
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    try { allowed.add(new URL(process.env.NEXT_PUBLIC_SITE_URL).origin); } catch { /* ignore bad env */ }
  }
  if (origin) return !allowed.has(origin);
  const site = req.headers.get('sec-fetch-site');
  if (site) return site !== 'same-origin' && site !== 'none';
  return strict; // no browser signals at all: allowed for public endpoints, refused for admin
}

const forbidden = () => NextResponse.json({ error: { code: 'CSRF', message: 'Cross-site request blocked' } }, { status: 403 });

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // ── API ────────────────────────────────────────────────
  if (pathname.startsWith('/api/')) {
    const isAdminApi = pathname.startsWith('/api/admin');
    if (!SAFE.has(req.method) && !pathname.startsWith('/api/webhooks/') && isCrossSite(req, isAdminApi)) return forbidden();
    if (!isAdminApi || pathname.startsWith('/api/admin/auth/')) return NextResponse.next();
    const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
    if (!session) return NextResponse.json({ error: { code: 'UNAUTHENTICATED', message: 'Please sign in' } }, { status: 401 });
    return NextResponse.next();
  }

  // ── Admin pages ────────────────────────────────────────
  if (pathname !== '/admin' && !pathname.startsWith('/admin/')) return NextResponse.next(); // normalised paths outside the admin
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (pathname === '/admin/login') {
    return session ? NextResponse.redirect(new URL('/admin', req.url)) : NextResponse.next();
  }
  if (!session) {
    const url = new URL('/admin/login', req.url);
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }
  const needed = requiredFor(pathname);
  if (needed && !can(session.role, needed)) {
    const fallback = session.role === 'editor' ? '/admin/products' : '/admin';
    if (pathname !== fallback) return NextResponse.redirect(new URL(fallback, req.url));
  }
  const res = NextResponse.next();
  res.headers.set('Cache-Control', 'no-store'); // never cache admin screens in shared caches
  return res;
}

export const config = { matcher: ['/admin/:path*', '/api/:path*'] };
