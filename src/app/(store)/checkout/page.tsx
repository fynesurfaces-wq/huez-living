import { getSettings } from '@/lib/store/data';
import { pageMeta } from '@/lib/store/seo';
import { CheckoutClient } from '@/components/store/CheckoutClient';
import { StoreBanner } from '@/components/store/StoreBanner';
import { INDIAN_STATES } from '@/lib/commerce/checkout-schema';

export const metadata = pageMeta({ title: 'Secure checkout', path: '/checkout', noindex: true });

export default async function CheckoutPage() {
  const s = await getSettings();
  return (
    <section className="container py-10 sm:py-16">
      <StoreBanner compact eyebrow="Huez Living" title="Checkout" />
      <CheckoutClient states={[...INDIAN_STATES]} codEnabled={!!s.cod?.enabled} returnsDays={s.returns?.windowDays ?? 0} />
    </section>
  );
}
