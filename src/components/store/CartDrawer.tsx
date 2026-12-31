'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { cartSubtotal, useCart } from '@/lib/store/cart';
import { formatINR } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;

export function CartDrawer({ freeAbove }: { freeAbove: number }) {
  const { lines, open, setOpen, setQty, remove } = useCart();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, setOpen]);
  if (!mounted) return null;

  const subtotal = cartSubtotal(lines);
  const remaining = freeAbove > 0 ? Math.max(0, freeAbove - subtotal) : 0;
  const progress = freeAbove > 0 ? Math.min(100, (subtotal / freeAbove) * 100) : 100;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Your bag">
          <motion.div className="absolute inset-0 bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
          <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.55, ease: EASE }} className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-brass/15 bg-ivory shadow-pop">
            <div className="flex items-center justify-between border-b border-sand px-6 py-5">
              <p className="font-display text-2xl text-ink">Your bag</p>
              <button onClick={() => setOpen(false)} aria-label="Close bag" className="rounded-full p-2 hover:bg-sand"><X className="h-5 w-5" /></button>
            </div>
            {freeAbove > 0 && lines.length > 0 && (
              <div className="border-b border-sand px-6 py-4">
                <p className="text-xs text-ink-soft">{remaining > 0 ? <>Add <strong className="text-ink">{formatINR(remaining)}</strong> more for free shipping</> : <strong className="text-sage-700">You&apos;ve unlocked free shipping</strong>}</p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-sand"><motion.div className="h-full rounded-full bg-brass" initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.8, ease: EASE }} /></div>
              </div>
            )}
            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sand text-brass"><ShoppingBag className="h-6 w-6" /></span>
                <p className="mt-5 font-display text-2xl text-ink">Your bag is empty</p>
                <p className="mt-2 text-sm text-muted-foreground">Find something that brings your room its hue.</p>
                <Link href="/collections" onClick={() => setOpen(false)} className="btn-primary mt-8">Explore collections</Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-sand overflow-y-auto px-6">
                  {lines.map((l) => (
                    <li key={l.key} className="flex gap-4 py-5">
                      <Link href={`/products/${l.slug}`} onClick={() => setOpen(false)} className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-sand">
                        {l.image && <Image src={l.image} alt={l.name} fill sizes="96px" className="object-cover" />}
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex justify-between gap-3">
                          <div className="min-w-0">
                            <Link href={`/products/${l.slug}`} onClick={() => setOpen(false)} className="font-display text-lg leading-snug text-ink hover:text-brass">{l.name}</Link>
                            {l.variantName && <p className="text-xs text-muted-foreground">{l.variantName}</p>}
                          </div>
                          <button onClick={() => remove(l.key)} aria-label={`Remove ${l.name}`} className="h-fit rounded-full p-1 text-muted-foreground hover:text-ink"><X className="h-4 w-4" /></button>
                        </div>
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                          <div className="flex items-center rounded-full border border-sand">
                            <button onClick={() => setQty(l.key, l.qty - 1)} disabled={l.qty <= 1} aria-label="Decrease quantity" className="p-2 disabled:opacity-30"><Minus className="h-3 w-3" /></button>
                            <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">{l.qty}</span>
                            <button onClick={() => setQty(l.key, l.qty + 1)} disabled={l.qty >= Math.min(20, l.max)} aria-label="Increase quantity" className="p-2 disabled:opacity-30"><Plus className="h-3 w-3" /></button>
                          </div>
                          <span className="font-medium tabular-nums">{formatINR(l.price * l.qty)}</span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-sand px-6 py-6">
                  <div className="flex items-center justify-between"><span className="text-sm text-ink-soft">Subtotal</span><span className="font-display text-2xl text-ink">{formatINR(subtotal)}</span></div>
                  <p className="mt-1 text-xs text-muted-foreground">Prices include GST. Shipping and COD fees are calculated at checkout.</p>
                  <Link href="/checkout" onClick={() => setOpen(false)} className="btn-primary mt-5 w-full"><Lock className="h-4 w-4" /> Secure checkout</Link>
                </div>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
