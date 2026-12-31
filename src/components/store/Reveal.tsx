'use client';

import { motion, useReducedMotion, type Variants } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Fades + rises into view once. Honours "reduce motion". */
export function Reveal({ children, delay = 0, y = 28, className, as = 'div' }: { children: React.ReactNode; delay?: number; y?: number; className?: string; as?: 'div' | 'section' | 'li' }) {
  const reduce = useReducedMotion();
  const M = motion[as];
  return (
    <M className={className} initial={reduce ? false : { opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.9, ease: EASE, delay }}>
      {children}
    </M>
  );
}

const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const item: Variants = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } } };

/** Staggered grid: children appear one after another. */
export function Stagger({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.ul className={className} variants={container} initial={reduce ? false : 'hidden'} whileInView="show" viewport={{ once: true, margin: '-60px' }}>
      {children}
    </motion.ul>
  );
}
export function StaggerItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return <motion.li className={className} variants={item}>{children}</motion.li>;
}

/** Headline that reveals line by line (masked rise). */
export function SplitLines({ lines, className, lineClassName }: { lines: React.ReactNode[]; className?: string; lineClassName?: string }) {
  const reduce = useReducedMotion();
  return (
    <span className={className}>
      {lines.map((l, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em]">
          <motion.span className={`block ${lineClassName ?? ''}`} initial={reduce ? false : { y: '105%' }} animate={{ y: 0 }} transition={{ duration: 1.1, ease: EASE, delay: 0.15 + i * 0.12 }}>
            {l}
          </motion.span>
        </span>
      ))}
    </span>
  );
}
