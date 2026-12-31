'use client';

import { useState } from 'react';
import { Loader2, MapPin } from 'lucide-react';

export function PincodeCheck() {
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function check(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[1-9]\d{5}$/.test(pin)) { setMsg({ ok: false, text: 'Enter a valid 6-digit pincode' }); return; }
    setBusy(true);
    try {
      const r = await fetch(`/api/pincode?pin=${pin}`).then((x) => x.json());
      const d = r.data;
      if (!d) setMsg({ ok: false, text: r?.error?.message ?? 'Could not check right now' });
      else if (!d.serviceable) setMsg({ ok: false, text: "We don't deliver to this pincode yet" });
      else setMsg({ ok: true, text: d.estimated && d.minDays ? `Delivery in ${d.minDays}${d.maxDays && d.maxDays !== d.minDays ? `–${d.maxDays}` : ''} days${d.codAvailable ? ' · Cash on delivery available' : ''}` : `We deliver here${d.codAvailable ? ' · Cash on delivery available' : ''}` });
    } catch { setMsg({ ok: false, text: 'Could not check right now' }); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={check} className="mt-6">
      <label htmlFor="pdp-pin" className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-soft">Check delivery</label>
      <div className="mt-2 flex items-center gap-2 rounded-full border border-sand bg-ivory py-1 pl-4 pr-1 focus-within:border-brass">
        <MapPin className="h-4 w-4 text-brass" />
        <input id="pdp-pin" value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 6)); setMsg(null); }} inputMode="numeric" placeholder="Enter pincode" className="w-full bg-transparent py-2 text-sm focus:outline-none" />
        <button className="rounded-full bg-ink px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-ivory disabled:opacity-60" disabled={busy}>{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Check'}</button>
      </div>
      {msg && <p className={`mt-2 text-xs ${msg.ok ? 'text-sage-700' : 'text-terracotta'}`} aria-live="polite">{msg.text}</p>}
    </form>
  );
}
