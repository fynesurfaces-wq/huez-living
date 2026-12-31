'use client';

import { useState } from 'react';
import { Loader2, Package } from 'lucide-react';
import { formatDate, formatINR } from '@/lib/utils';

interface Result { orderNumber: number; status: string; total: number; placedAt: string; payment: { method: string; status: string }; shipment: { courier?: string; awb?: string; trackingUrl?: string; status?: string; eta?: string } | null; items: { name: string; qty: number }[]; timeline: { status: string; at: string }[] }
const STEPS = ['Pending', 'Confirmed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered'];
const field = 'w-full rounded-xl border border-sand bg-white px-4 py-3 text-sm focus:border-brass focus:outline-none focus:ring-4 focus:ring-brass/10';

export function TrackOrderForm() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [r, setR] = useState<Result | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true); setErr(''); setR(null);
    try {
      const res = await fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderNumber: f.order.replace(/\D/g, ''), contact: f.contact }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j?.error?.message || 'Something went wrong');
      setR(j.data);
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  }
  const step = r ? STEPS.indexOf(r.status) : -1;
  return (
    <>
      <form onSubmit={submit} className="mt-8 grid gap-4 sm:grid-cols-[1fr_1.4fr_auto]">
        <label><span className="sr-only">Order number</span><input name="order" required inputMode="numeric" maxLength={12} placeholder="Order no. e.g. 1042" className={field} /></label>
        <label><span className="sr-only">Email or mobile</span><input name="contact" required maxLength={254} placeholder="Email or mobile" className={field} /></label>
        <button className="btn-primary" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Track'}</button>
      </form>
      {err && <p role="alert" className="mt-4 text-sm text-terracotta">{err}</p>}
      {r && (
        <div className="mt-10 rounded-[1.75rem] bg-paper p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2"><p className="font-display text-2xl text-ink">Order #{r.orderNumber}</p><p className="text-sm text-muted-foreground">Placed {formatDate(r.placedAt)} · {formatINR(r.total)}</p></div>
          {r.status === 'Cancelled' || r.status === 'Returned' ? (
            <p className="mt-6 rounded-xl bg-terracotta-50 px-4 py-3 text-sm text-terracotta-700">This order was {r.status.toLowerCase()}.</p>
          ) : (
            <ol className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-1">
              {STEPS.map((s, i) => (
                <li key={s} className="text-center">
                  <span className={`mx-auto block h-1.5 rounded-full ${i <= step ? 'bg-brass' : 'bg-sand'}`} />
                  <span className={`mt-2 block text-[10px] uppercase tracking-wide sm:text-xs ${i === step ? 'font-semibold text-ink' : 'text-muted-foreground'}`}>{s}</span>
                </li>
              ))}
            </ol>
          )}
          {r.shipment?.awb && (
            <p className="mt-8 flex flex-wrap items-center gap-3 break-words text-sm text-ink-soft"><Package className="h-5 w-5 shrink-0 text-brass" />{r.shipment.courier} · AWB {r.shipment.awb}{r.shipment.status ? ` · ${r.shipment.status}` : ''}{r.shipment.trackingUrl && <a className="sm:ml-auto text-brass underline" href={r.shipment.trackingUrl} target="_blank" rel="noopener noreferrer">Live tracking</a>}</p>
          )}
          <ul className="mt-6 text-sm text-ink-soft">{r.items.map((i, k) => <li key={k}>{i.name} × {i.qty}</li>)}</ul>
        </div>
      )}
    </>
  );
}
