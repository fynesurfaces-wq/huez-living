'use client';

import Image from 'next/image';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { Img } from '@/lib/store/types';

export function ProductGallery({ images, name }: { images: Img[]; name: string }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const list = images.length ? images : [];
  const cur = list[i];
  return (
    <div className="flex min-w-0 flex-col-reverse gap-4 lg:flex-row">
      {list.length > 1 && (
        <ul className="no-scrollbar flex min-w-0 gap-3 overflow-x-auto p-1 lg:max-h-[42rem] lg:shrink-0 lg:flex-col lg:overflow-y-auto" aria-label="Product images">
          {list.map((im, k) => (
            <li key={k} className="shrink-0">
              <button onClick={() => setI(k)} aria-label={`Show image ${k + 1}`} aria-current={k === i} className={cn('relative block h-24 w-20 overflow-hidden rounded-xl bg-sand transition-all duration-300', k === i ? 'ring-2 ring-brass ring-offset-2 ring-offset-ivory' : 'opacity-60 hover:opacity-100')}>
                <Image src={im.url} alt="" fill sizes="80px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div
        className="relative aspect-[4/5] flex-1 cursor-zoom-in overflow-hidden rounded-[1.75rem] bg-sand"
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
        onMouseLeave={() => setZoom(null)}
      >
        <AnimatePresence mode="wait">
          {cur ? (
            <motion.div key={cur.url + i} initial={{ opacity: 0, scale: 1.03 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0">
              <Image src={cur.url} alt={cur.alt || name} fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover transition-transform duration-300 ease-out" style={zoom ? { transform: 'scale(1.8)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined} />
            </motion.div>
          ) : (
            <div className="flex h-full items-center justify-center font-display text-7xl text-brass-300">{name.slice(0, 1)}</div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
