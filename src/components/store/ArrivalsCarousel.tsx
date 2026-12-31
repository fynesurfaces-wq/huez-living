'use client';

import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ProductCard as Product } from '@/lib/store/types';
import { ProductCard } from './ProductCard';

/** A manually controlled, touch-scrollable carousel. */
export function Carousel({ children, label }: { children: ReactNode; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ previous: false, next: false });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => {
      const previous = el.scrollLeft > 2;
      const next = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
      setEdges((old) => old.previous === previous && old.next === next ? old : { previous, next });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    el.addEventListener('scroll', update, { passive: true });
    return () => { observer.disconnect(); el.removeEventListener('scroll', update); };
  }, [children]);

  const move = (direction: number) => {
    const el = track.current;
    if (!el) return;
    const gap = Number.parseFloat(window.getComputedStyle(el).columnGap) || 0;
    const step = ((el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth) + gap;
    el.scrollTo({ left: el.scrollLeft + direction * step, behavior: 'instant' });
  };

  return (
    <div className="mt-6 sm:mt-10" role="region" aria-label={label} aria-roledescription="carousel">
      <div ref={track} className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 sm:gap-5">
        {Children.map(children, (child) => <div className="w-[82%] min-w-0 shrink-0 snap-start sm:w-[46%] lg:w-[calc((100%_-_60px)/4)]">{child}</div>)}
      </div>
      {(edges.previous || edges.next) && <div className="mt-3 flex justify-end gap-2">
        <button type="button" disabled={!edges.previous} onClick={() => move(-1)} aria-label={`Previous ${label}`} className="flex h-11 w-11 items-center justify-center rounded-full border border-brass/30 text-ink disabled:opacity-35"><ChevronLeft className="h-5 w-5" /></button>
        <button type="button" disabled={!edges.next} onClick={() => move(1)} aria-label={`Next ${label}`} className="flex h-11 w-11 items-center justify-center rounded-full border border-brass/30 text-ink disabled:opacity-35"><ChevronRight className="h-5 w-5" /></button>
      </div>}
    </div>
  );
}

export function ArrivalsCarousel({ products, label = 'New arrivals' }: { products: Product[]; label?: string }) {
  return <Carousel label={label}>{products.map((p) => <ProductCard key={p._id} p={p} sizes="(min-width:1024px) 25vw, (min-width:640px) 46vw, 82vw" />)}</Carousel>;
}
