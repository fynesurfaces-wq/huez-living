import { z } from 'zod';
import { body, ok, route } from '@/lib/api';
import { limitByIp } from '@/lib/security';
import { Lead } from '@/models';

export const dynamic = 'force-dynamic';

/** Public lead capture: contact form, bulk/corporate enquiry, callback request, newsletter. */
const schema = z
  .object({
    type: z.enum(['contact', 'bulk', 'callback', 'newsletter']).default('contact'),
    name: z.string().trim().max(100).optional(),
    email: z.string().trim().toLowerCase().email().optional(),
    phone: z.string().trim().regex(/^(?:\+?91[\s-]?)?[6-9]\d{9}$/, 'Enter a valid Indian mobile number').optional(),
    city: z.string().trim().max(60).optional(),
    message: z.string().trim().max(3000).optional(),
    sourcePage: z.string().max(200).optional(),
    website: z.string().max(0, 'Spam detected').optional(), // honeypot
  })
  .refine((l) => l.email || l.phone, { message: 'Email or phone is required', path: ['email'] });

export const POST = route(async (req) => {
  const { website: _hp, ...data } = await body(req, schema);
  await Lead.create(data);
  return ok({ received: true }, { status: 201 });
}, { before: (req) => limitByIp(req, 'leads', 8, 10 * 60 * 1000) });
