'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import { cn, formatINR } from '@/lib/utils';

const PRICE_BANDS: [string, number | undefined, number | undefined][] = [['Any price', undefined, undefined], ['Under ₹1,000', undefined, 999], ['₹1,000 – ₹3,000', 1000, 3000], ['₹3,000 – ₹6,000', 3000, 6000], ['Above ₹6,000', 6000, undefined]];

export function CollectionToolbar({ total, sort, inStock, min, max }: { total: number; sort: string; inStock: boolean; min?: number; max?: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const go = (patch: Record<string, string | undefined>) => {
    const u = new URLSearchParams(sp.toString());
    u.delete('page');
    Object.entries(patch).forEach(([k, v]) => (v ? u.set(k, v) : u.delete(k)));
    start(() => router.push(`${pathname}${u.toString() ? `?${u}` : ''}`, { scroll: false }));
  };
  const band = PRICE_BANDS.findIndex(([, a, b]) => a === min && b === max);
  return (
    <div className="flex flex-col gap-4 border-y border-sand py-4 lg:flex-row lg:items-center lg:justify-between">
      <p className="flex items-center gap-2 text-sm text-ink-soft" aria-live="polite">{pending && <Loader2 className="h-4 w-4 animate-spin text-brass" />}{total} {total === 1 ? 'piece' : 'pieces'}{min !== undefined || max !== undefined ? ` · ${min !== undefined ? formatINR(min) : '₹0'} – ${max !== undefined ? formatINR(max) : 'any'}` : ''}</p>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <div className="no-scrollbar flex w-full min-w-0 gap-1.5 overflow-x-auto pb-1 lg:w-auto lg:max-w-full">
          {PRICE_BANDS.map(([label, a, b], i) => (
            <button key={label} onClick={() => go({ min: a?.toString(), max: b?.toString() })} aria-pressed={band === i || (band === -1 && i === 0)} className={cn('shrink-0 rounded-full px-3.5 py-2 text-xs transition-colors', (band === i || (band === -1 && i === 0 && min === undefined && max === undefined)) ? 'bg-ink text-ivory' : 'bg-sand/70 text-ink-soft hover:bg-sand')}>{label}</button>
          ))}
        </div>
        <button onClick={() => go({ stock: inStock ? undefined : '1' })} aria-pressed={inStock} className={cn('rounded-full px-3.5 py-2 text-xs transition-colors', inStock ? 'bg-ink text-ivory' : 'bg-sand/70 text-ink-soft hover:bg-sand')}>In stock only</button>
        <label className="ml-auto flex items-center gap-2 text-xs text-ink-soft lg:ml-3">
          <span className="sr-only sm:not-sr-only">Sort</span>
          <select value={sort} onChange={(e) => go({ sort: e.target.value === 'featured' ? undefined : e.target.value })} className="rounded-full border border-sand bg-ivory px-4 py-2 text-xs text-ink focus:border-brass focus:outline-none">
            <option value="featured">Featured</option><option value="new">Newest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option>
          </select>
        </label>
      </div>
    </div>
  );
}
