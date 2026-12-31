/** RFC 9116 — tells security researchers how to report a vulnerability responsibly. */
export const dynamic = 'force-static';

export function GET() {
  const contact = process.env.SECURITY_CONTACT || process.env.NEXT_PUBLIC_SECURITY_CONTACT || 'mailto:security@huezliving.com';
  const expires = new Date(Date.now() + 180 * 86400000).toISOString();
  const body = [`Contact: ${contact}`, `Expires: ${expires}`, 'Preferred-Languages: en, hi', `Canonical: ${(process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '')}/.well-known/security.txt`, ''].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' } });
}
