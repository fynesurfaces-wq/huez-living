import type { Faq } from '@/lib/store/types';
import { JsonLd } from './JsonLd';
import { Reveal } from './Reveal';

/**
 * The page's 12 FAQs: 6 in the left column, 6 in the right.
 * Uses native <details>, so answers are in the HTML for search & AI crawlers
 * and work without JavaScript. Renders nothing until FAQs are written.
 */
export function FaqSection({ items, title = 'Questions, answered', eyebrow = 'FAQ', id = 'faq' }: { items: Faq[]; title?: string; eyebrow?: string; id?: string }) {
  const list = items.slice(0, 12);
  if (!list.length) return null;
  const cols = [list.slice(0, 6), list.slice(6, 12)];
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="bg-paper py-20 sm:py-28">
      <div className="container">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">{eyebrow}</p>
          <h2 id={`${id}-title`} className="mt-3 font-display text-display-md font-medium text-ink">{title}</h2>
        </Reveal>
        <div className="mt-14 grid gap-x-14 lg:grid-cols-2">
          {cols.map((col, c) =>
            col.length ? (
              <div key={c} className="border-t border-sand">
                {col.map((f, i) => (
                  <details key={i} className="group border-b border-sand [&_summary::-webkit-details-marker]:hidden">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-6 text-left">
                      <h3 className="font-display text-xl font-medium leading-snug text-ink transition-colors group-hover:text-brass">{f.q}</h3>
                      <span aria-hidden className="relative mt-2 h-3 w-3 shrink-0">
                        <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-brass" />
                        <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-brass transition-transform duration-300 group-open:rotate-90 group-open:opacity-0" />
                      </span>
                    </summary>
                    <p className="-mt-1 pb-6 pr-8 text-[15px] leading-relaxed text-ink-soft">{f.a}</p>
                  </details>
                ))}
              </div>
            ) : null
          )}
        </div>
      </div>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: list.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }} />
    </section>
  );
}
