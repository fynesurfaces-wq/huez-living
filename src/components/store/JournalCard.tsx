import Image from 'next/image';
import Link from 'next/link';
import type { BlogCard } from '@/lib/store/types';
import { formatDate } from '@/lib/utils';

export function JournalCard({ b, large }: { b: BlogCard; large?: boolean }) {
  const meta = [b.category, b.publishedAt && formatDate(b.publishedAt), b.readingMinutes && `${b.readingMinutes} min read`].filter(Boolean).join(' · ');
  return (
    <Link href={`/journal/${b.slug}`} className={`group block ${large ? 'overflow-hidden rounded-[2rem] bg-ink shadow-pop lg:grid lg:grid-cols-[1.35fr_1fr]' : ''}`}>
      <div className={`relative overflow-hidden bg-sand ${large ? 'aspect-[16/10] lg:aspect-auto lg:min-h-[360px]' : 'aspect-[4/3] rounded-[1.5rem]'}`}>
        {b.cover ? <Image src={b.cover.url} alt={b.cover.alt || b.title} fill sizes={large ? '(min-width:1024px) 55vw, 95vw' : '(min-width:768px) 33vw, 90vw'} className="object-contain" /> : <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-terracotta/70 via-brass/50 to-ink" />}
      </div>
        {large ? (
          <div className="flex flex-col justify-center p-6 text-ivory sm:p-10 lg:p-12">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brass-300">{meta || 'From the Huez journal'}</p>
            <h2 className="mt-3 max-w-4xl font-display text-3xl font-medium leading-tight sm:text-4xl lg:text-5xl">{b.title}</h2>
            {b.excerpt && <p className="mt-4 hidden max-w-2xl text-base leading-relaxed text-ivory/80 sm:block">{b.excerpt}</p>}
            <span className="mt-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-ivory">Read the story <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span></span>
          </div>
        ) : null}
      {!large && <div className="px-1 pb-2 pt-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-brass">{meta || 'From the Huez journal'}</p>
        <h3 className="mt-3 font-display text-2xl font-medium leading-snug text-ink transition-colors group-hover:text-brass">{b.title}</h3>
        {b.excerpt && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-soft">{b.excerpt}</p>}
        <span className="link-underline mt-5 inline-block text-xs font-semibold uppercase tracking-[0.15em] text-ink">Read story</span>
      </div>}
    </Link>
  );
}
