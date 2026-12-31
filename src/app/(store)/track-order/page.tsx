import { getFaqs } from '@/lib/store/data';
import { pageMeta } from '@/lib/store/seo';
import { StoreBanner } from '@/components/store/StoreBanner';
import { FaqSection } from '@/components/store/Faq';
import { TrackOrderForm } from '@/components/store/TrackOrderForm';

export const metadata = pageMeta({ title: 'Track your order', description: 'Check the status and courier tracking of your Huez Living order with your order number and email or mobile.', path: '/track-order' });

export default async function TrackOrderPage() {
  const faqs = await getFaqs('track-order');
  return (
    <>
      <section className="container pb-14 pt-5 sm:pb-24 sm:pt-8">
        <StoreBanner compact eyebrow="Order support" title="Track your order" intro="Enter your order number and the email or mobile number used at checkout." />
        <div className="mx-auto max-w-2xl pt-4"><TrackOrderForm /></div>
      </section>
      <FaqSection items={faqs} />
    </>
  );
}
