'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { Img } from '@/lib/store/types';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Hero image with a slow clip-reveal, gentle parallax and a floating product card. */
export function HeroVisual({ image: hero, cardImg, cardName, cardHref, className }: { image?: Img; cardImg?: Img; cardName?: string; cardHref?: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const cardY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -80]);
  return (
    <div ref={ref} className={cn('relative aspect-[3/4] overflow-hidden rounded-[2rem]', className)}>
      {hero && (
        <Image src={hero.url} alt={hero.alt || 'Styled home decor'} fill priority sizes="(min-width:1024px) 42vw, 45vw" className="object-fill" />
      )}
      {cardImg && cardHref && (
        <motion.div style={{ y: cardY }} initial={reduce ? false : { opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, ease: EASE, delay: 0.9 }} className="absolute bottom-4 left-4 hidden w-44 sm:left-6 sm:block sm:w-56">
          <Link href={cardHref} className="group block rounded-[1.25rem] bg-ivory p-2.5 shadow-pop">
            <div className="relative aspect-square overflow-hidden rounded-xl bg-sand"><Image src={cardImg.url} alt={cardImg.alt || cardName || ''} fill sizes="220px" className="object-cover transition-transform duration-700 group-hover:scale-105" /></div>
            <p className="px-1.5 pb-1 pt-3 font-display text-base leading-tight text-ink">{cardName}</p>
            <p className="px-1.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-brass">Shop now →</p>
          </Link>
        </motion.div>
      )}
      <motion.span aria-hidden initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.2, duration: 0.8, ease: EASE }} className="absolute right-4 top-4 hidden h-28 w-28 items-center justify-center rounded-full bg-terracotta text-center font-display text-sm italic leading-tight text-white shadow-pop sm:flex">
        <span>New<br />season<br />edit</span>
      </motion.span>
    </div>
  );
}
