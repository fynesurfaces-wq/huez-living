import { z } from 'zod';

export const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
] as const;

const id = z.string().regex(/^[a-f\d]{24}$/i);
/** "+91 98765-43210", "098765 43210" → "9876543210" */
export const indianMobile = z
  .string()
  .trim()
  .transform((s) => s.replace(/[\s()-]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, ''))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'));
const text = (max: number, min = 1) => z.string().trim().min(min).max(max).transform((s) => s.replace(/[<>]/g, ''));

export const cartLines = z.array(z.object({ productId: id, variantId: id.optional(), qty: z.coerce.number().int().min(1).max(20) })).min(1, 'Your bag is empty').max(50);

export const quoteSchema = z.object({
  lines: cartLines,
  couponCode: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, 'Invalid code').optional().or(z.literal('').transform(() => undefined)),
  method: z.enum(['cashfree', 'cod']).default('cashfree'),
});

export const checkoutSchema = quoteSchema.extend({
  customer: z.object({
    name: text(100, 2),
    email: z.string().trim().toLowerCase().email('Enter a valid email').max(254),
    phone: indianMobile,
    acceptsMarketing: z.boolean().optional(),
  }),
  address: z.object({
    line1: text(200, 5),
    line2: text(200, 0).optional(),
    landmark: text(120, 0).optional(),
    city: text(80, 2),
    state: z.enum(INDIAN_STATES, { message: 'Choose your state' }),
    pincode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit pincode'),
  }),
  note: text(500, 0).optional(),
  website: z.string().max(0).optional(), // honeypot
});
export type CheckoutBody = z.infer<typeof checkoutSchema>;
