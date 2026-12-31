'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/**
 * Bag lives in the browser. It's a convenience copy only — at checkout the
 * server re-reads every price and stock level from the database, so editing
 * localStorage can't change what a customer pays.
 */
export interface CartLine { key: string; productId: string; variantId?: string; slug: string; name: string; variantName?: string; image?: string; price: number; qty: number; max: number }

interface CartState {
  lines: CartLine[];
  open: boolean;
  add: (l: Omit<CartLine, 'key' | 'qty'>, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  setOpen: (v: boolean) => void;
}

const MAX_LINES = 50;
const MAX_QTY = 20;

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      open: false,
      add: (l, qty = 1) =>
        set((s) => {
          const key = `${l.productId}:${l.variantId ?? ''}`;
          const cap = Math.min(MAX_QTY, Math.max(0, l.max));
          const existing = s.lines.find((x) => x.key === key);
          const lines = existing
            ? s.lines.map((x) => (x.key === key ? { ...x, ...l, qty: Math.min(cap, x.qty + qty) } : x))
            : [...s.lines, { ...l, key, qty: Math.min(cap, qty) }].slice(-MAX_LINES);
          return { lines, open: true };
        }),
      setQty: (key, qty) => set((s) => ({ lines: s.lines.map((x) => (x.key === key ? { ...x, qty: Math.max(1, Math.min(Math.min(MAX_QTY, x.max), qty)) } : x)) })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((x) => x.key !== key) })),
      clear: () => set({ lines: [] }),
      setOpen: (open) => set({ open }),
    }),
    {
      name: 'huez-bag',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ lines: s.lines }),
      // Never trust stored data blindly (it is user-editable)
      merge: (persisted, current) => {
        const raw = (persisted as { lines?: unknown })?.lines;
        const lines = Array.isArray(raw)
          ? (raw as CartLine[])
              .filter((l) => l && typeof l.productId === 'string' && typeof l.name === 'string' && Number.isFinite(l.price) && Number.isFinite(l.qty))
              .map((l) => ({ ...l, qty: Math.max(1, Math.min(MAX_QTY, Math.floor(l.qty))), image: typeof l.image === 'string' && (l.image.startsWith('/') || l.image.startsWith('https://')) ? l.image : undefined }))
              .slice(0, MAX_LINES)
          : [];
        return { ...current, lines };
      },
    }
  )
);

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty, 0);
export const cartSubtotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.price * l.qty, 0);
