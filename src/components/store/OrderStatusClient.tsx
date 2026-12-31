'use client';

import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useCart } from '@/lib/store/cart';

/** Clears the bag once the order is safe; while payment is pending, re-checks every few seconds. */
export function OrderStatusClient({ state, retry }: { state: 'ok' | 'failed' | 'pending'; retry?: { sessionId: string; mode: 'sandbox' | 'production' } }) {
  const router = useRouter();
  const clear = useCart((s) => s.clear);
  const [tries, setTries] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => { if (state === 'ok') clear(); }, [state, clear]);
  useEffect(() => {
    if (state !== 'pending' || tries >= 10) return;
    const t = setTimeout(() => { setTries((n) => n + 1); router.refresh(); }, 4000);
    return () => clearTimeout(t);
  }, [state, tries, router]);
  if (state !== 'pending' || !retry || tries < 4) return null;
  return (
    <div className="mb-8 rounded-2xl bg-sand/60 p-5 text-center text-sm text-ink-soft">
      <Script src="https://sdk.cashfree.com/js/v3/cashfree.js" onReady={() => setReady(true)} />
      Didn&apos;t finish paying?{' '}
      <button disabled={!ready} onClick={() => window.Cashfree?.({ mode: retry.mode }).checkout({ paymentSessionId: retry.sessionId, redirectTarget: '_self' })} className="font-semibold text-brass underline disabled:opacity-50">Complete payment</button>
    </div>
  );
}
