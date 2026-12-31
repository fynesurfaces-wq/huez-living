import { ok, requireStaff, route } from '@/lib/api';
import { permissionsFor } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  const staff = await requireStaff();
  return ok({ user: staff, permissions: permissionsFor(staff.role) });
});
