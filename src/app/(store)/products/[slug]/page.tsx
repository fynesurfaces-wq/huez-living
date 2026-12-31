import Link from 'next/link';
import { notFound } from 'next/navigation';
import { RotateCcw, ShieldCheck, Star, Truck } from 'lucide-react';
import { productFaqs } from '@/lib/store/product-faqs';
import { getFaqs, getProduct, getRelated, getReviews, getSettings } from '@/lib/store/data';
import { abs, pageMeta } from '@/lib/store/seo';
import { formatDate, formatINR } from '@/lib/utils';
import { StoreBanner } from '@/components/store/StoreBanner';
import { BuyBox } from '@/components/store/BuyBox';
import { PincodeCheck } from '@/components/store/PincodeCheck';
import { FaqSection } from '@/components/store/Faq';
import { JsonLd } from '@/components/store/JsonLd';
import { ProductCard } from '@/components/store/ProductCard';
import { ProductGallery } from '@/components/store/ProductGallery';
import { Reveal, Stagger, StaggerItem } from '@/components/store/Reveal';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  return pageMeta({ title: p.name, description: p.shortDescription, path: `/products/${p.slug}`, seo: p.seo, image: p.images[0] });
}

export default async function ProductPage({ params }: Props) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const [s, related, reviews, faqs] = await Promise.all([getSettings(), getRelated(p), getReviews(p), getFaqs(`product:${p.slug}`)]);
  const avg = reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : 0;
  const stock = p.variants.length ? p.variants.reduce((n, v) => n + v.stock, 0) : p.stock;
  const prices = p.variants.length ? p.variants.map((v) => v.price) : [p.price];
  const dims = p.dimensionsCm && [p.dimensionsCm.l, p.dimensionsCm.w, p.dimensionsCm.h].some(Boolean) ? `${[p.dimensionsCm.l, p.dimensionsCm.w, p.dimensionsCm.h].filter(Boolean).join(' × ')} cm` : null;
  const specs = [...p.attributes, ...(dims ? [{ name: 'Dimensions', value: dims }] : []), ...(p.weightGrams ? [{ name: 'Weight', value: `${p.weightGrams >= 1000 ? `${(p.weightGrams / 1000).toFixed(1)} kg` : `${p.weightGrams} g`}` }] : []), { name: 'SKU', value: p.sku }];

  const shippingLine = s.shipping?.freeAbove ? `Free shipping on orders above ${formatINR(s.shipping.freeAbove)}${s.shipping.flatRate ? `; ${formatINR(s.shipping.flatRate)} below that` : ''}.` : s.shipping?.flatRate ? `Flat ${formatINR(s.shipping.flatRate)} shipping per order.` : 'Free shipping on every order.';

  return (
    <>
      <section className="container pt-5 sm:pt-8">
        <StoreBanner compact contain eyebrow={p.category?.name || 'The Huez collection'} title={p.name} image={p.images[0]} />
        <div className="mt-8 grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <Reveal y={16}><ProductGallery images={p.images} name={p.name} /></Reveal>
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Reveal y={16} delay={0.1}>
              {p.category && <Link href={`/collections/${p.category.slug}`} className="eyebrow hover:underline">{p.category.name}</Link>}
              {reviews.length > 0 && (
                <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm text-ink-soft hover:text-brass">
                  <span className="flex text-brass" aria-hidden>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`h-3.5 w-3.5 ${i < Math.round(avg) ? 'fill-current' : 'opacity-30'}`} />)}</span>
                  {avg.toFixed(1)} · {reviews.length} review{reviews.length === 1 ? '' : 's'}
                </a>
              )}
              {p.shortDescription && <p className="mt-5 text-[17px] leading-relaxed text-ink-soft">{p.shortDescription}</p>}
              <div className="mt-8 rounded-[1.25rem] border border-brass/10 bg-paper p-5 sm:p-6"><BuyBox p={p} /></div>
              <PincodeCheck />
              {p.highlights.length > 0 && (
                <ul className="mt-8 space-y-2.5 border-t border-sand pt-7">
                  {p.highlights.map((h) => <li key={h} className="flex gap-3 text-sm text-ink-soft"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-brass" />{h}</li>)}
                </ul>
              )}
              <ul className="mt-8 grid gap-4 rounded-2xl bg-paper p-5 text-sm sm:grid-cols-3">
                <li className="flex gap-3 sm:flex-col sm:gap-2"><Truck className="h-5 w-5 shrink-0 text-brass" /><span className="text-ink-soft">{s.shipping?.freeAbove ? `Free over ${formatINR(s.shipping.freeAbove)}` : 'Tracked delivery'}</span></li>
                {s.cod?.enabled && <li className="flex gap-3 sm:flex-col sm:gap-2"><ShieldCheck className="h-5 w-5 shrink-0 text-brass" /><span className="text-ink-soft">Cash on delivery</span></li>}
                {s.returns?.windowDays ? <li className="flex gap-3 sm:flex-col sm:gap-2"><RotateCcw className="h-5 w-5 shrink-0 text-brass" /><span className="text-ink-soft">{s.returns.windowDays}-day returns</span></li> : null}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="container grid gap-12 py-24 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <Reveal>
          <h2 className="font-display text-4xl font-medium text-ink">About this piece</h2>
          {p.description ? <div className="prose-huez mt-6" dangerouslySetInnerHTML={{ __html: p.description }} /> : <p className="mt-6 text-ink-soft">{p.shortDescription}</p>}
        </Reveal>
        <Reveal delay={0.1} className="space-y-10">
          <div>
            <h2 className="font-display text-3xl font-medium text-ink">Specifications</h2>
            <dl className="mt-5 divide-y divide-sand border-y border-sand">
              {specs.map((a) => <div key={a.name} className="grid grid-cols-[9rem_1fr] gap-4 py-3.5 text-sm"><dt className="text-muted-foreground">{a.name}</dt><dd className="text-ink">{a.value}</dd></div>)}
            </dl>
          </div>
          <div>
            <h2 className="font-display text-3xl font-medium text-ink">Delivery &amp; returns</h2>
            <ul className="mt-5 space-y-3 text-sm leading-relaxed text-ink-soft">
              <li>{shippingLine}</li>
              {s.cod?.enabled && <li>Cash on delivery available{s.cod.fee ? ` (${formatINR(s.cod.fee)} fee)` : ''}{s.cod.maxOrder ? ` on orders up to ${formatINR(s.cod.maxOrder)}` : ''}.</li>}
              {s.returns?.windowDays ? <li>Returns accepted within {s.returns.windowDays} days of delivery.</li> : null}
              <li>Prices include GST.</li>
            </ul>
          </div>
        </Reveal>
      </section>

      {reviews.length > 0 && (
        <section id="reviews" className="border-t border-sand bg-paper py-24">
          <div className="container">
            <Reveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div><p className="eyebrow">Reviews</p><h2 className="mt-3 font-display text-display-md font-medium text-ink">What customers say</h2></div>
              <p className="font-display text-5xl text-ink">{avg.toFixed(1)}<span className="text-xl text-muted-foreground"> / 5</span></p>
            </Reveal>
            <ul className="mt-12 grid gap-5 md:grid-cols-2">
              {reviews.map((r) => (
                <li key={r._id} className="rounded-2xl bg-ivory p-7">
                  <div className="flex items-center justify-between">
                    <span className="flex text-brass" aria-label={`${r.rating} out of 5`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`h-4 w-4 ${i < r.rating ? 'fill-current' : 'opacity-25'}`} />)}</span>
                    <time className="text-xs text-muted-foreground" dateTime={r.createdAt}>{formatDate(r.createdAt)}</time>
                  </div>
                  {r.title && <h3 className="mt-4 font-display text-xl text-ink">{r.title}</h3>}
                  {r.body && <p className="mt-2 text-sm leading-relaxed text-ink-soft">{r.body}</p>}
                  <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">{r.name}{r.verifiedPurchase && <span className="ml-2 font-normal normal-case tracking-normal text-sage-700">· Verified buyer</span>}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="container py-24">
          <Reveal><p className="eyebrow">Pairs beautifully with</p><h2 className="mt-3 font-display text-display-md font-medium text-ink">Complete the look</h2></Reveal>
          <Stagger className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">{related.slice(0, 4).map((r) => <StaggerItem key={r._id}><ProductCard p={r} /></StaggerItem>)}</Stagger>
        </section>
      )}

      <FaqSection items={faqs.length ? faqs : productFaqs(p, s)} title={`About the ${p.name}`} />

      <JsonLd
        data={{
          '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.sku, description: p.shortDescription, url: abs(`/products/${p.slug}`),
          image: p.images.map((i) => abs(i.url)), brand: { '@type': 'Brand', name: s.storeName },
          ...(p.category && { category: p.category.name }),
          additionalProperty: p.attributes.map((a) => ({ '@type': 'PropertyValue', name: a.name, value: a.value })),
          offers: prices.length > 1
            ? { '@type': 'AggregateOffer', priceCurrency: 'INR', lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: prices.length, availability: `https://schema.org/${stock > 0 ? 'InStock' : 'OutOfStock'}` }
            : { '@type': 'Offer', priceCurrency: 'INR', price: p.price, availability: `https://schema.org/${stock > 0 ? 'InStock' : 'OutOfStock'}`, url: abs(`/products/${p.slug}`), itemCondition: 'https://schema.org/NewCondition',
                shippingDetails: { '@type': 'OfferShippingDetails', shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' }, shippingRate: { '@type': 'MonetaryAmount', currency: 'INR', value: s.shipping?.freeAbove && p.price >= s.shipping.freeAbove ? 0 : s.shipping?.flatRate ?? 0 } },
                ...(s.returns?.windowDays ? { hasMerchantReturnPolicy: { '@type': 'MerchantReturnPolicy', applicableCountry: 'IN', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: s.returns.windowDays, returnMethod: 'https://schema.org/ReturnByMail' } } : {}) },
          ...(reviews.length > 0 && {
            aggregateRating: { '@type': 'AggregateRating', ratingValue: Number(avg.toFixed(1)), reviewCount: reviews.length },
            review: reviews.slice(0, 5).map((r) => ({ '@type': 'Review', author: { '@type': 'Person', name: r.name }, reviewRating: { '@type': 'Rating', ratingValue: r.rating }, ...(r.body && { reviewBody: r.body }), datePublished: r.createdAt })),
          }),
        }}
      />
    </>
  );
}
