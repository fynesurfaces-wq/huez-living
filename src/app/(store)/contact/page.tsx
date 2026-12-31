import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { getFaqs, getSettings } from '@/lib/store/data';
import { pageMeta } from '@/lib/store/seo';
import { StoreBanner } from '@/components/store/StoreBanner';
import { ContactForm } from '@/components/store/LeadForm';
import { FaqSection } from '@/components/store/Faq';
import { Reveal } from '@/components/store/Reveal';

export const metadata = pageMeta({ title: 'Contact Huez Living — Orders, Bulk & Interior Projects', description: 'Questions about an order, bulk or corporate gifting, or an interior project? Write to the Huez Living team or request a callback.', path: '/contact' });

export default async function ContactPage() {
  const [s, faqs] = await Promise.all([getSettings(), getFaqs('contact')]);
  const wa = s.contact?.whatsapp?.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1');
  const address = s.contact?.address?.trim() || 'Shop No. 213, 2nd Floor, Auris Galleria, Link Road, above ICICI Bank, Malad West, Mumbai';
  const mapQuery = encodeURIComponent(address);
  return (
    <>
      <section className="container pb-14 pt-5 sm:pb-24 sm:pt-8">
        <StoreBanner eyebrow="Contact Huez Living" title="We’d love to hear from you" intro="Orders, styling advice, bulk gifting or interior projects. Our studio is here to help." image={{ url: '/banner/sanni-sahil-txRYsL9Kj2E-unsplash.jpg', alt: 'Interior styling inspiration' }} />
        <div className="mt-10 grid gap-14 lg:grid-cols-[1fr_1.3fr]">
          <Reveal>
            <h2 className="font-display text-4xl font-medium text-ink">Contact details</h2>
            <ul className="mt-10 space-y-5 text-sm">
              {s.contact?.email && <li className="flex items-center gap-4"><Mail className="h-5 w-5 text-brass" /><a href={`mailto:${s.contact.email}`} className="link-underline text-ink">{s.contact.email}</a></li>}
              {s.contact?.phone && <li className="flex items-center gap-4"><Phone className="h-5 w-5 text-brass" /><a href={`tel:${s.contact.phone.replace(/\s/g, '')}`} className="link-underline text-ink">{s.contact.phone}</a></li>}
              {wa && <li className="flex items-center gap-4"><MessageCircle className="h-5 w-5 text-brass" /><a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="link-underline text-ink">Chat on WhatsApp</a></li>}
              <li className="flex gap-4"><MapPin className="h-5 w-5 shrink-0 text-brass" /><address className="whitespace-pre-line not-italic text-ink-soft">{address}</address></li>
            </ul>
          </Reveal>
          <Reveal delay={0.1} className="rounded-[1.5rem] border border-brass/10 bg-paper p-7 shadow-[0_18px_60px_rgba(27,38,31,.05)] sm:p-10"><ContactForm /></Reveal>
        </div>
        <section className="mt-14" aria-labelledby="visit-studio-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <h2 id="visit-studio-heading" className="font-display text-4xl font-medium text-ink">Visit our studio</h2>
            <a href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noopener noreferrer" className="link-underline text-sm text-ink">Open in Google Maps</a>
          </div>
          <iframe
            title="Map showing the Huez Living studio location"
            src="https://www.google.com/maps/embed?pb=!1m16!1m12!1m3!1d3768.0657161611803!2d72.8349495!3d19.192331849999995!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!2m1!1sShop%20No.%20213%2C%202nd%20Floor%2C%20Auris%20Galleria%2C%20Link%20Road%2C%20above%20ICICI%20Bank%2C%20Malad%20West%2C%20Mumbai!5e0!3m2!1sen!2sin!4v1798707723846!5m2!1sen!2sin"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="h-80 w-full rounded-2xl border-0 sm:h-96"
          />
        </section>
      </section>
      <FaqSection items={faqs} />
    </>
  );
}
