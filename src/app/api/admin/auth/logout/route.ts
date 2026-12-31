import { cookies } from 'next/headers';
import { body, ok, route } from '@/lib/api';
import { SESSION_COOKIE, verifySession } from '@/lib/session';
import { audit } from '@/lib/security';
import { User } from '@/models';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

/** POST { everywhere?: true } — "everywhere" bumps tokenVersion so every device is signed out. */
const schema = z.object({ everywhere: z.boolean().optional() });

export const POST = route(async (req) => {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  const { everywhere = false } = await body(req, schema);
  if (session && everywhere) await User.updateOne({ _id: session.sub }, { $inc: { tokenVersion: 1 } });
  if (session) await audit(req, everywhere ? 'logout.everywhere' : 'logout', { actor: session.name, actorId: session.sub });
  (await cookies()).delete(SESSION_COOKIE);
  return ok({ signedOut: true });
});
