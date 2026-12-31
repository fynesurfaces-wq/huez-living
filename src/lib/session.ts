/**
 * Staff session tokens (edge-safe, used by middleware AND route handlers).
 *
 * Single-origin app → one HttpOnly, Secure, SameSite=Lax cookie holding a
 * signed JWT (HS256 via `jose`). JavaScript can never read it. Each token
 * carries the user's `tv` (token version); bumping it in the DB (logout-all,
 * password change, deactivation, role change) revokes every live session.
 */
import { SignJWT, jwtVerify } from 'jose';
import type { Role } from './permissions';

// `__Host-` prefix (production): browser refuses it unless Secure, Path=/, no Domain — blocks subdomain cookie injection.
export const SESSION_COOKIE = process.env.NODE_ENV === 'production' ? '__Host-huez_admin' : 'huez_admin';

export interface SessionPayload {
  sub: string; // user id
  role: Role;
  name: string;
  tv: number; // token version
}

const secret = () => {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error('AUTH_SECRET must be set and at least 32 characters');
  return new TextEncoder().encode(s);
};

export const sessionHours = () => Math.min(72, Math.max(1, Number(process.env.SESSION_HOURS) || 12));

export async function signSession(p: SessionPayload) {
  return new SignJWT({ role: p.role, name: p.name, tv: p.tv })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(p.sub)
    .setIssuer('huez-living')
    .setAudience('huez-admin')
    .setIssuedAt()
    .setExpirationTime(`${sessionHours()}h`)
    .sign(secret());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { issuer: 'huez-living', audience: 'huez-admin', algorithms: ['HS256'] });
    return { sub: String(payload.sub), role: payload.role as Role, name: String(payload.name ?? ''), tv: Number(payload.tv ?? 0) };
  } catch {
    return null;
  }
}

export const sessionCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: sessionHours() * 3600,
});
