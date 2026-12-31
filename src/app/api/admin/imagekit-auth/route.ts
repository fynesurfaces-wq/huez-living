import crypto from 'node:crypto';
import { ApiError, ok, requireStaff, route } from '@/lib/api';
import { P } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

/**
 * Signed, short-lived credentials so the admin browser can upload straight to
 * ImageKit (files never pass through Vercel). The private key never leaves the server.
 * Signature = HMAC-SHA1(privateKey, token + expire), as ImageKit's upload API requires.
 */
export const GET = route(async () => {
  await requireStaff(P.MEDIA_UPLOAD);
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  const publicKey = process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY;
  if (!privateKey || !publicKey) throw new ApiError(503, 'ImageKit is not configured yet (set the IMAGEKIT keys in .env)', 'UPLOADS_DISABLED');
  const token = crypto.randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 10 * 60; // 10 minutes
  const signature = crypto.createHmac('sha1', privateKey).update(token + expire).digest('hex');
  return ok({ token, expire, signature, publicKey, urlEndpoint: process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT });
});
