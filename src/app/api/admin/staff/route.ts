import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { body, ok, requireStaff, route } from '@/lib/api';
import { P } from '@/lib/permissions';
import { audit } from '@/lib/security';
import { User } from '@/models';

export const dynamic = 'force-dynamic';

const strongPassword = z
  .string()
  .min(10, 'At least 10 characters')
  .max(128)
  .regex(/[a-z]/, 'Add a lowercase letter')
  .regex(/[A-Z]/, 'Add an uppercase letter')
  .regex(/[0-9]/, 'Add a number');

export const GET = route(async () => {
  await requireStaff(P.USERS_MANAGE);
  const users = await User.find().sort({ createdAt: 1 }).select('name email role isActive lastLoginAt createdAt').lean();
  return ok(users);
});

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  password: strongPassword,
  role: z.enum(['admin', 'editor']),
});

export const POST = route(async (req) => {
  const me = await requireStaff(P.USERS_MANAGE);
  const { password, ...data } = await body(req, schema);
  const user = await User.create({ ...data, passwordHash: await bcrypt.hash(password, 12) });
  await audit(req, 'staff.create', { actor: me.name, actorId: me.id, target: user.email, meta: { role: user.role } });
  return ok({ _id: user._id, name: user.name, email: user.email, role: user.role, isActive: user.isActive }, { status: 201 });
});
