import { ok, requireStaff, route } from '@/lib/api';
import { Category, Product } from '@/models';

export const dynamic = 'force-dynamic';

/** Lightweight lists for select inputs (category picker, related products…). */
export const GET = route(async (req) => {
  await requireStaff();
  const what = req.nextUrl.searchParams.get('what');
  if (what === 'products') {
    return ok(await Product.find().sort({ name: 1 }).limit(500).select('name sku slug').lean());
  }
  return ok(await Category.find().sort({ sortOrder: 1, name: 1 }).select('name slug parent').lean());
});
