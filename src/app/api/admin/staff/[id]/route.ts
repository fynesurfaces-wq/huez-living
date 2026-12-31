import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { ApiError, body, ok, requireStaff, route } from '@/lib/api';
import { P } from '@/lib/permissions';
import { audit } from '@/lib/security';
import { User } from '@/models';

export const dynamic = 'force-dynamic';

type Ctx = { id: string };

const schema = z.object({
  role: z.enum(['admin', 'editor']).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(10).max(128).regex(/[a-z]/).regex(/[A-Z]/).regex(/[0-9]/).optional(),
});

async function target(me: string, id: string) {
  if (me === id) throw new ApiError(400, 'You can’t change your own account here', 'SELF');
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'User not found', 'NOT_FOUND');
  if (user.role === 'superadmin') throw new ApiError(403, 'Super Admin accounts are protected', 'PROTECTED');
  return user;
}

/** Any change here signs the person out everywhere (tokenVersion bump). */
export const PATCH = route<Ctx>(async (req, { params }) => {
  const me = await requireStaff(P.USERS_MANAGE);
  const user = await target(me.id, params.id);
  const { role, isActive, password } = await body(req, schema);
  if (role) user.role = role;
  if (typeof isActive === 'boolean') user.isActive = isActive;
  if (password) user.passwordHash = await bcrypt.hash(password, 12);
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();
  await audit(req, 'staff.update', { actor: me.name, actorId: me.id, target: user.email, meta: { role, isActive, passwordReset: !!password } });
  return ok({ _id: user._id, name: user.name, email: user.email, role: user.role, isActive: user.isActive });
});

export const DELETE = route<Ctx>(async (req, { params }) => {
  const me = await requireStaff(P.USERS_MANAGE);
  const user = await target(me.id, params.id);
  await user.deleteOne();
  await audit(req, 'staff.delete', { actor: me.name, actorId: me.id, target: user.email });
  return ok({ deleted: true });
});
