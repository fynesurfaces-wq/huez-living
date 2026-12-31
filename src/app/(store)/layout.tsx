import { Header } from '@/components/store/Header';
import { Footer } from '@/components/store/Footer';
import { JsonLd } from '@/components/store/JsonLd';
import { getSettings } from '@/lib/store/data';
import { SITE_URL, abs } from '@/lib/store/seo';

// Rendered per request; the data underneath is cached and refreshed on admin saves.
export const dynamic = 'force-dynamic';

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const sameAs = Object.values(s.social ?? {}).filter(Boolean);
  return (
    <>
      <a href="#main" className="sr-only z-[100] rounded-full bg-ink px-4 py-2 text-ivory focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <div className="storefront-theme">
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </div>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org', '@type': 'OnlineStore', '@id': `${SITE_URL}/#org`, name: s.storeName, legalName: s.legalName || undefined, url: SITE_URL,
            ...(s.logo?.url && { logo: abs(s.logo.url) }), ...(s.contact?.email && { email: s.contact.email }), ...(s.contact?.phone && { telephone: s.contact.phone }),
            ...(sameAs.length && { sameAs }), ...(s.gstin && { taxID: s.gstin }), areaServed: { '@type': 'Country', name: 'India' }, currenciesAccepted: 'INR',
          },
          { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: s.storeName, url: SITE_URL, inLanguage: 'en-IN', publisher: { '@id': `${SITE_URL}/#org` }, potentialAction: { '@type': 'SearchAction', target: `${SITE_URL}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' } },
        ]}
      />
    </>
  );
}
