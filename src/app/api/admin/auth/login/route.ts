import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { cookies } from 'next/headers';
import { ApiError, body, ok, route } from '@/lib/api';
import { audit, limitByIp, rateLimit } from '@/lib/security';
import { SESSION_COOKIE, sessionCookieOptions, signSession } from '@/lib/session';
import { permissionsFor, type Role } from '@/lib/permissions';
import { User } from '@/models';

export const dynamic = 'force-dynamic';

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(254), password: z.string().min(1).max(128) });
// Equalises response time when the email doesn't exist (no account enumeration).
const DUMMY = bcrypt.hashSync('timing-equaliser-not-a-password', 12);
const MAX_FAILS = 5;
const LOCK_MINUTES = 15;
const INVALID = () => new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');

/**
 * Layers of brute-force defence:
 *  1. 10 attempts / 15 min per IP
 *  2. 20 attempts / hour per email from ANY IP (distributed attacks)
 *  3. account lock for 15 min after 5 straight failures
 *  4. same error + same timing whether or not the account exists
 *  5. every attempt written to the audit log
 */
export const POST = route(async (req) => {
  const { email, password } = await body(req, schema);
  await rateLimit(`login-email:${email}`, 20, 60 * 60 * 1000);

  const user = await User.findOne({ email }).select('+passwordHash +failedLogins +lockUntil');
  if (user?.lockUntil && user.lockUntil.getTime() > Date.now()) {
    await bcrypt.compare(password, DUMMY);
    await audit(req, 'login.locked', { actor: email });
    throw new ApiError(423, `Too many failed attempts. This account is locked for ${LOCK_MINUTES} minutes.`, 'ACCOUNT_LOCKED');
  }

  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY);
  if (!user || !valid) {
    if (user) {
      const fails = (user.failedLogins ?? 0) + 1;
      await User.updateOne({ _id: user._id }, fails >= MAX_FAILS ? { failedLogins: 0, lockUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) } : { failedLogins: fails });
    }
    await audit(req, 'login.failed', { actor: email });
    throw INVALID();
  }
  if (!user.isActive) {
    await audit(req, 'login.disabled', { actor: email, actorId: String(user._id) });
    throw INVALID(); // don't reveal that the account exists
  }

  await User.updateOne({ _id: user._id }, { lastLoginAt: new Date(), failedLogins: 0, $unset: { lockUntil: 1 } });
  const token = await signSession({ sub: String(user._id), role: user.role as Role, name: user.name, tv: user.tokenVersion ?? 0 });
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions());
  await audit(req, 'login.success', { actor: user.name, actorId: String(user._id) });
  return ok({ user: { id: String(user._id), name: user.name, email: user.email, role: user.role }, permissions: permissionsFor(user.role as Role) });
}, { before: (req) => limitByIp(req, 'login', 10, 15 * 60 * 1000) });
