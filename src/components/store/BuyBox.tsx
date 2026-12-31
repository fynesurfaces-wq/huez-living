'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCart } from '@/lib/store/cart';
import type { ProductFull } from '@/lib/store/types';
import { Price } from './Price';

export function BuyBox({ p }: { p: Pick<ProductFull, '_id' | 'slug' | 'name' | 'price' | 'compareAtPrice' | 'stock' | 'variants' | 'images'> }) {
  const add = useCart((s) => s.add);
  const firstAvailable = p.variants.find((v) => v.stock > 0) ?? p.variants[0];
  const [vid, setVid] = useState(firstAvailable?._id);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const v = useMemo(() => p.variants.find((x) => x._id === vid), [p.variants, vid]);
  const price = v?.price ?? p.price;
  const compare = v ? v.compareAtPrice : p.compareAtPrice;
  const stock = v ? v.stock : p.stock;
  const max = Math.min(20, stock);

  function onAdd() {
    if (stock <= 0) return;
    add({ productId: p._id, variantId: v?._id, slug: p.slug, name: p.name, variantName: v?.name, image: (v?.image ?? p.images[0])?.url, price, max: stock }, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <div className="space-y-7">
      <Price price={price} compareAt={compare} size="lg" />
      {p.variants.length > 0 && (
        <fieldset>
          <legend className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-ink-soft">Option: <span className="text-ink">{v?.name}</span></legend>
          <div className="flex flex-wrap gap-2">
            {p.variants.map((x) => (
              <button key={x._id} type="button" onClick={() => { setVid(x._id); setQty(1); }} aria-pressed={x._id === vid} className={cn('relative rounded-full border px-5 py-2.5 text-sm transition-all duration-300', x._id === vid ? 'border-ink bg-ink text-ivory' : 'border-sand bg-ivory text-ink hover:border-ink/40', x.stock === 0 && 'text-muted-foreground line-through decoration-1')}>
                {x.name}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <p className={cn('flex items-center gap-2 text-sm', stock === 0 ? 'text-terracotta' : stock <= 5 ? 'text-terracotta' : 'text-sage-700')}>
        <span className={cn('h-2 w-2 rounded-full', stock === 0 ? 'bg-terracotta' : stock <= 5 ? 'animate-pulse bg-terracotta' : 'bg-sage')} />
        {stock === 0 ? 'Sold out' : stock <= 5 ? 'Low stock — order soon' : 'In stock, ready to ship'}
      </p>
      <div className="flex flex-wrap gap-3">
        <div className="flex shrink-0 items-center rounded-full border border-sand bg-ivory">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1 || stock === 0} aria-label="Decrease quantity" className="p-4 disabled:opacity-30"><Minus className="h-3.5 w-3.5" /></button>
          <span className="w-8 text-center tabular-nums" aria-live="polite" aria-label="Quantity">{stock === 0 ? 0 : qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.min(max, q + 1))} disabled={qty >= max || stock === 0} aria-label="Increase quantity" className="p-4 disabled:opacity-30"><Plus className="h-3.5 w-3.5" /></button>
        </div>
        <motion.button whileTap={{ scale: 0.98 }} type="button" onClick={onAdd} disabled={stock === 0} className="btn-primary min-w-[9rem] flex-1 disabled:bg-stone-300">
          {added ? <><Check className="h-4 w-4" /> Added to bag</> : stock === 0 ? 'Sold out' : <><ShoppingBag className="h-4 w-4" /> Add to bag</>}
        </motion.button>
      </div>
    </div>
  );
}
