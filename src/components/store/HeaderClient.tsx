'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { cartCount, useCart } from '@/lib/store/cart';
import type { MenuCategory } from '@/lib/store/types';
import { StoreLogo } from './Logo';
import { CartDrawer } from './CartDrawer';

const EASE = [0.22, 1, 0.36, 1] as const;

export function HeaderClient({ menu, logo, freeAbove }: { menu: MenuCategory[]; logo: string | null; freeAbove: number }) {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [mega, setMega] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [search, setSearch] = useState(false);
  const [mounted, setMounted] = useState(false);
  const lines = useCart((s) => s.lines);
  const setOpen = useCart((s) => s.setOpen);
  const closeT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const count = mounted ? cartCount(lines) : 0;

  useEffect(() => {
    setMounted(true);
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => { setMega(false); setMobile(false); setMoreOpen(false); setSearch(false); }, [pathname]);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1280px)');
    const closeMenu = () => { if (desktop.matches) { setMobile(false); setMoreOpen(false); } else setMega(false); };
    desktop.addEventListener('change', closeMenu);
    return () => desktop.removeEventListener('change', closeMenu);
  }, []);
  useEffect(() => {
    document.body.style.overflow = mobile || search ? 'hidden' : '';
    const k = (e: KeyboardEvent) => e.key === 'Escape' && (setMega(false), setMobile(false), setSearch(false));
    window.addEventListener('keydown', k);
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [mobile, search]);

  const openMega = () => { clearTimeout(closeT.current); setMega(true); };
  const closeMega = () => { closeT.current = setTimeout(() => setMega(false), 160); };

  return (
    <>
      <header className={cn('sticky top-0 z-40 border-b border-ink/10 bg-ivory text-ink shadow-[0_4px_24px_rgba(27,38,31,0.05)] transition-all duration-500 ease-premium', scrolled ? 'bg-ivory/95 backdrop-blur-xl' : 'bg-ivory')}>
        <div className={cn('container grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center transition-all duration-500 ease-premium', scrolled ? 'h-16' : 'h-20')}>
          <div className="flex min-w-0 items-center gap-1">
            <button className="-ml-2 rounded-full p-2 text-ink transition-colors hover:bg-sand xl:hidden" aria-label="Open menu" onClick={() => setMobile(true)}><Menu className="h-5 w-5" /></button>
            <nav aria-label="Primary" className="hidden xl:block">
              <ul className="flex items-center gap-4 text-[12px] font-medium tracking-wide text-ink xl:gap-5">
                <li><Link href="/" className="link-underline py-2">Home</Link></li>
                <li onMouseEnter={openMega} onMouseLeave={closeMega}>
                  <Link href="/collections" aria-expanded={mega} aria-controls="mega" onFocus={openMega} className="group flex items-center gap-1 py-2">
                    <span className="link-underline">Shop All</span>
                    <ChevronDown className={cn('h-3.5 w-3.5 transition-transform duration-300', mega && 'rotate-180')} />
                  </Link>
                </li>
                <li><Link href="/journal" className="link-underline py-2">Blog</Link></li>
                <li><Link href="/about" className="link-underline py-2">Our Story</Link></li>
                <li><Link href="/contact" className="link-underline py-2">Contact</Link></li>
                <li><Link href="/home-decor" className="link-underline py-2">Locations</Link></li>
              </ul>
            </nav>
          </div>

          <Link href="/" aria-label="Huez Living — home" className="max-w-[38vw] justify-self-center xl:max-w-none">
            <StoreLogo src={logo} className={cn('origin-center transition-transform duration-500 ease-premium', scrolled && 'scale-90')} />
          </Link>

          <div className="flex items-center justify-end gap-1">
            <button className="rounded-full p-2.5 text-ink transition-colors hover:bg-sand" aria-label="Search" onClick={() => setSearch(true)}><Search className="h-[18px] w-[18px]" /></button>
            <button className="relative rounded-full p-2.5 text-ink transition-colors hover:bg-sand" aria-label={`Bag, ${count} item${count === 1 ? '' : 's'}`} onClick={() => setOpen(true)}>
              <ShoppingBag className="h-[18px] w-[18px]" />
              <AnimatePresence>
                {count > 0 && (
                  <motion.span key={count} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brass px-1 text-[10px] font-semibold text-white">
                    {count}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>

        {/* Mega menu */}
        <AnimatePresence>
          {mega && (
            <motion.div id="mega" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: EASE }} onMouseEnter={openMega} onMouseLeave={closeMega} className="absolute inset-x-0 top-full hidden max-h-[70vh] overflow-y-auto border-t border-brass/20 bg-paper shadow-pop xl:block">
              <div className="container py-10">
                <div className="grid max-w-4xl grid-cols-2 gap-x-16 gap-y-5">
                  {menu.map((m) => (
                    <div key={m._id} className="border-l border-brass/30 pl-4">
                      <Link href={`/collections/${m.slug}`} className="font-display text-xl font-medium text-ink transition-colors hover:text-brass">{m.name}</Link>
                      <ul className="mt-1.5 space-y-1">
                        {m.children.map((c) => <li key={c._id}><Link href={`/collections/${c.slug}`} className="text-sm text-ink-soft transition-colors hover:text-brass">{c.name}</Link></li>)}
                      </ul>
                    </div>
                  ))}
                  <div><Link href="/collections" className="text-sm font-semibold text-brass hover:underline">View all collections →</Link></div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobile && (
          <div className="fixed inset-0 z-[60] xl:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <motion.div className="absolute inset-0 bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobile(false)} />
            <motion.nav initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ duration: 0.5, ease: EASE }} className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-ivory" aria-label="Mobile">
              <div className="flex h-20 items-center justify-between border-b border-sand px-6"><StoreLogo src={logo} /><button onClick={() => setMobile(false)} aria-label="Close menu" className="rounded-full p-2"><X className="h-5 w-5" /></button></div>
              <ul className="flex-1 overflow-y-auto px-6 py-6" onClick={(event) => { if ((event.target as HTMLElement).closest('a')) setMobile(false); }}>
                <li className="border-b border-sand py-3"><Link href="/" className="font-display text-2xl text-ink">Home</Link></li>
                <li className="border-b border-sand py-3"><Link href="/collections" className="font-display text-2xl text-ink">Shop All</Link></li>
                <li className="border-b border-sand py-3"><Link href="/journal" className="font-display text-2xl text-ink">Blog</Link></li>
                <li className="border-b border-sand py-3"><button type="button" aria-expanded={moreOpen} aria-controls="mobile-more" onClick={() => setMoreOpen((value) => !value)} className="flex w-full items-center justify-between font-display text-2xl text-ink">More <ChevronDown className={cn('h-5 w-5 transition-transform', moreOpen && 'rotate-180')} /></button>
                  <AnimatePresence initial={false}>
                    {moreOpen && <motion.div id="mobile-more" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><ul className="space-y-3 pb-2 pt-4 pl-1 text-base text-ink-soft"><li><Link href="/about">Our Story</Link></li><li><Link href="/contact">Contact</Link></li><li><Link href="/home-decor">Locations</Link></li><li><Link href="/collections" className="font-semibold text-brass">View all collections <span aria-hidden>→</span></Link></li></ul></motion.div>}
                  </AnimatePresence>
                </li>
              </ul>
            </motion.nav>
          </div>
        )}
      </AnimatePresence>

      {/* Search */}
      <AnimatePresence>
        {search && (
          <motion.div className="fixed inset-0 z-[60] overflow-y-auto bg-ivory/95 pb-8 backdrop-blur-xl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Search">
            <div className="container pt-10">
              <div className="flex justify-end"><button onClick={() => setSearch(false)} aria-label="Close search" className="rounded-full p-2 hover:bg-sand"><X className="h-6 w-6" /></button></div>
              <form action="/search" className="mx-auto mt-12 max-w-3xl" onSubmit={(e) => { e.preventDefault(); const q = new FormData(e.currentTarget).get('q')?.toString().trim(); if (q) router.push(`/search?q=${encodeURIComponent(q.slice(0, 80))}`); }}>
                <label htmlFor="site-search" className="eyebrow">Search the store</label>
                <div className="mt-4 flex min-w-0 items-center gap-4 border-b-2 border-ink pb-3">
                  <Search className="h-6 w-6 text-brass" />
                  <input id="site-search" name="q" autoFocus maxLength={80} placeholder="Vases, pampas, cushion covers…" className="min-w-0 flex-1 bg-transparent font-display text-3xl text-ink placeholder:text-stone-400 focus:outline-none sm:text-5xl" />
                </div>
                <div className="mt-8 flex flex-wrap gap-2">
                  {menu.slice(0, 6).map((m) => <Link key={m._id} href={`/collections/${m.slug}`} className="rounded-full border border-sand px-4 py-2 text-sm text-ink-soft transition-colors hover:border-brass hover:text-brass">{m.name}</Link>)}
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <CartDrawer freeAbove={freeAbove} />
    </>
  );
}
