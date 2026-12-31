'use client';

import Image from 'next/image';
import Link from 'next/link';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Banknote, Check, CreditCard, Loader2, Lock, MapPin, Tag, X } from 'lucide-react';
import { useCart } from '@/lib/store/cart';
import type { Pricing } from '@/lib/commerce/pricing';
import { cn, formatINR } from '@/lib/utils';

declare global {
  interface Window { Cashfree?: (o: { mode: 'sandbox' | 'production' }) => { checkout: (o: { paymentSessionId: string; redirectTarget?: '_self' | '_modal' }) => Promise<unknown> } }
}

type Method = 'cashfree' | 'cod';
type Errors = Record<string, string>;
const field = 'w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink placeholder:text-stone-400 transition focus:outline-none focus:ring-4 focus:ring-brass/10';
const fieldOk = 'border-sand focus:border-brass';
const fieldBad = 'border-terracotta focus:border-terracotta';

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json?.error?.message || 'Something went wrong'), { code: json?.error?.code, details: json?.error?.details, status: res.status });
  return json.data as T;
}

export function CheckoutClient({ states, codEnabled, returnsDays }: { states: string[]; codEnabled: boolean; returnsDays: number }) {
  const router = useRouter();
  const { lines, setQty, remove, clear } = useCart();
  const [mounted, setMounted] = useState(false);
  const [method, setMethod] = useState<Method>('cashfree');
  const [coupon, setCoupon] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [pricing, setPricing] = useState<Pricing | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [banner, setBanner] = useState('');
  const [pin, setPin] = useState<{ state: 'idle' | 'checking' | 'ok' | 'no'; text?: string }>({ state: 'idle' });
  const [sdkReady, setSdkReady] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => setMounted(true), []);

  const payload = useMemo(() => lines.map((l) => ({ productId: l.productId, variantId: l.variantId, qty: l.qty })), [lines]);

  // Re-price on the server whenever the bag, coupon or payment method changes
  const runQuote = useCallback(async () => {
    if (!payload.length) { setPricing(null); return; }
    setQuoting(true);
    try {
      const p = await post<Pricing>('/api/checkout/quote', { lines: payload, couponCode: coupon || undefined, method });
      setPricing(p);
      // keep the local bag in sync with the server's truth
      p.issues.forEach((i) => {
        const key = `${i.productId}:${i.variantId ?? ''}`;
        if (i.problem === 'reduced' && i.available) setQty(key, i.available);
        if (i.problem === 'unavailable' || i.problem === 'out_of_stock') remove(key);
      });
      if (method === 'cod' && !p.codAllowed) setMethod('cashfree');
    } catch (e) {
      setBanner((e as Error).message);
    } finally {
      setQuoting(false);
    }
  }, [payload, coupon, method, setQty, remove]);
  useEffect(() => { if (mounted) { const t = setTimeout(runQuote, 250); return () => clearTimeout(t); } }, [runQuote, mounted]);

  async function checkPin(v: string) {
    if (!/^[1-9]\d{5}$/.test(v)) { setPin({ state: 'idle' }); return; }
    setPin({ state: 'checking' });
    try {
      const kg = (pricing?.weightGrams ?? 500) / 1000;
      const r = await fetch(`/api/pincode?pin=${v}&cod=${method === 'cod' ? 1 : 0}&kg=${kg}`).then((x) => x.json());
      const d = r.data;
      if (!d) setPin({ state: 'idle' });
      else if (!d.serviceable) setPin({ state: 'no', text: "Sorry — we don't deliver to this pincode yet" });
      else setPin({ state: 'ok', text: d.estimated && d.minDays ? `Delivers in ${d.minDays}${d.maxDays && d.maxDays !== d.minDays ? `–${d.maxDays}` : ''} days${d.codAvailable ? ' · COD available' : ''}` : 'We deliver here' });
    } catch { setPin({ state: 'idle' }); }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (placing || !pricing?.lines.length) return;
    setBanner(''); setErrors({});
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const body = {
      lines: payload, couponCode: coupon || undefined, method,
      customer: { name: f.name, email: f.email, phone: f.phone, acceptsMarketing: f.marketing === 'on' },
      address: { line1: f.line1, line2: f.line2 || undefined, landmark: f.landmark || undefined, city: f.city, state: f.state, pincode: f.pincode },
      note: f.note || undefined, website: f.website || undefined,
    };
    setPlacing(true);
    try {
      const r = await post<{ orderNumber: number; accessKey: string; method: Method; paymentSessionId?: string; mode?: 'sandbox' | 'production' }>('/api/checkout', body);
      const successUrl = `/checkout/success?order=${r.orderNumber}&key=${encodeURIComponent(r.accessKey)}`;
      if (r.method === 'cod') { clear(); router.push(successUrl); return; }
      if (!window.Cashfree) throw new Error('The payment window could not load. Please check your connection and try again.');
      await window.Cashfree({ mode: r.mode ?? 'sandbox' }).checkout({ paymentSessionId: r.paymentSessionId!, redirectTarget: '_self' });
    } catch (err) {
      const x = err as Error & { code?: string; details?: unknown };
      if (x.code === 'VALIDATION_ERROR' && Array.isArray(x.details)) {
        const m: Errors = {};
        (x.details as { field: string; message: string }[]).forEach((d) => (m[d.field.split('.').pop()!] = d.message));
        setErrors(m);
        setBanner('Please check the highlighted fields.');
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      } else {
        setBanner(x.message);
        if (x.details && typeof x.details === 'object' && 'pricing' in (x.details as object)) runQuote();
      }
      setPlacing(false);
    }
  }

  if (!mounted) return <div className="flex justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-brass" /></div>;
  if (!lines.length) {
    return (
      <div className="py-20 text-center">
        <p className="font-display text-3xl text-ink">Your bag is empty</p>
        <Link href="/collections" className="btn-primary mt-8">Explore collections</Link>
      </div>
    );
  }

  const input = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, span = '') => (
    <label className={span}>
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">{label}{props.required && <span className="text-terracotta"> *</span>}</span>
      <input name={name} aria-invalid={!!errors[name]} className={cn(field, errors[name] ? fieldBad : fieldOk)} {...props} />
      {errors[name] && <span className="mt-1 block text-xs text-terracotta">{errors[name]}</span>}
    </label>
  );

  return (
    <>
      <Script src="https://sdk.cashfree.com/js/v3/cashfree.js" strategy="afterInteractive" onReady={() => setSdkReady(true)} />
      <form ref={formRef} onSubmit={onSubmit} noValidate className="mt-10 grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
        <div className="space-y-10">
          <fieldset className="space-y-4">
            <legend className="mb-2 font-display text-2xl text-ink">Contact</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {input('name', 'Full name', { required: true, autoComplete: 'name', maxLength: 100 }, 'sm:col-span-2')}
              {input('email', 'Email', { required: true, type: 'email', autoComplete: 'email', maxLength: 254 })}
              {input('phone', 'Mobile', { required: true, type: 'tel', inputMode: 'tel', autoComplete: 'tel-national', maxLength: 16, placeholder: '10-digit mobile' })}
            </div>
            <label className="flex items-center gap-2.5 text-sm text-ink-soft"><input type="checkbox" name="marketing" className="h-4 w-4 accent-brass" /> Email me new arrivals and offers</label>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="mb-2 font-display text-2xl text-ink">Delivery address</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {input('line1', 'House / flat, building, street', { required: true, autoComplete: 'address-line1', maxLength: 200 }, 'sm:col-span-2')}
              {input('line2', 'Area / locality', { autoComplete: 'address-line2', maxLength: 200 })}
              {input('landmark', 'Landmark', { maxLength: 120 })}
              <label>
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">Pincode <span className="text-terracotta">*</span></span>
                <input name="pincode" required inputMode="numeric" autoComplete="postal-code" maxLength={6} aria-invalid={!!errors.pincode} onChange={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/\D/g, ''); if (e.currentTarget.value.length === 6) checkPin(e.currentTarget.value); }} className={cn(field, errors.pincode ? fieldBad : fieldOk)} />
                <AnimatePresence>
                  {pin.state !== 'idle' && (
                    <motion.span initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={cn('mt-1.5 flex items-center gap-1.5 text-xs', pin.state === 'no' ? 'text-terracotta' : 'text-sage-700')}>
                      {pin.state === 'checking' ? <Loader2 className="h-3 w-3 animate-spin" /> : <MapPin className="h-3 w-3" />}{pin.state === 'checking' ? 'Checking delivery…' : pin.text}
                    </motion.span>
                  )}
                </AnimatePresence>
                {errors.pincode && <span className="mt-1 block text-xs text-terracotta">{errors.pincode}</span>}
              </label>
              {input('city', 'City', { required: true, autoComplete: 'address-level2', maxLength: 80 })}
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">State <span className="text-terracotta">*</span></span>
                <select name="state" required defaultValue="" aria-invalid={!!errors.state} autoComplete="address-level1" className={cn(field, errors.state ? fieldBad : fieldOk)}>
                  <option value="" disabled>Choose your state</option>
                  {states.map((s) => <option key={s}>{s}</option>)}
                </select>
                {errors.state && <span className="mt-1 block text-xs text-terracotta">{errors.state}</span>}
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">Delivery note (optional)</span>
                <textarea name="note" rows={2} maxLength={500} className={cn(field, fieldOk)} />
              </label>
            </div>
            <div aria-hidden className="absolute left-[-9999px]"><input name="website" tabIndex={-1} autoComplete="off" /></div>
          </fieldset>

          <fieldset>
            <legend className="mb-4 font-display text-2xl text-ink">Payment</legend>
            <div className="grid gap-3">
              <PayOption checked={method === 'cashfree'} onSelect={() => setMethod('cashfree')} icon={<CreditCard className="h-5 w-5" />} title="Pay online" sub="UPI, cards, net banking & wallets — secured by Cashfree" />
              {codEnabled && <PayOption checked={method === 'cod'} disabled={!!pricing && !pricing.codAllowed} onSelect={() => setMethod('cod')} icon={<Banknote className="h-5 w-5" />} title="Cash on delivery" sub={pricing && !pricing.codAllowed ? pricing.codReason ?? 'Not available for this order' : 'Pay in cash when your order arrives'} />}
            </div>
          </fieldset>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-[1.75rem] bg-paper p-6 sm:p-8">
            <h2 className="font-display text-2xl text-ink">Order summary</h2>
            <ul className="mt-6 divide-y divide-sand">
              {lines.map((l) => (
                <li key={l.key} className="flex gap-4 py-4">
                  <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-sand">{l.image && <Image src={l.image} alt={l.name} fill sizes="64px" className="object-cover" />}<span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-semibold text-ivory">{l.qty}</span></div>
                  <div className="min-w-0 flex-1"><p className="text-sm font-medium text-ink">{l.name}</p>{l.variantName && <p className="text-xs text-muted-foreground">{l.variantName}</p>}</div>
                  <p className="text-sm tabular-nums">{formatINR((pricing?.lines.find((x) => x.productId === l.productId && x.variantId === l.variantId)?.price ?? l.price) * l.qty)}</p>
                </li>
              ))}
            </ul>

            <div className="mt-4 border-t border-sand pt-5">
              {coupon && !pricing?.couponError ? (
                <p className="flex items-center justify-between rounded-xl bg-sage-50 px-4 py-3 text-sm text-sage-700"><span className="flex items-center gap-2"><Tag className="h-4 w-4" /> <b>{coupon}</b> applied</span><button type="button" aria-label="Remove code" onClick={() => { setCoupon(''); setCouponInput(''); }}><X className="h-4 w-4" /></button></p>
              ) : (
                <div className="flex gap-2">
                  <label htmlFor="coupon" className="sr-only">Discount code</label>
                  <input id="coupon" value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase().replace(/\s/g, ''))} maxLength={30} placeholder="Discount code" className={cn(field, fieldOk, 'py-2.5')} />
                  <button type="button" onClick={() => setCoupon(couponInput)} disabled={!couponInput} className="btn-outline px-5 py-2.5">Apply</button>
                </div>
              )}
              {pricing?.couponError && coupon && <p className="mt-2 text-xs text-terracotta">{pricing.couponError}</p>}
            </div>

            <dl className={cn('mt-6 space-y-2.5 text-sm transition-opacity', quoting && 'opacity-60')}>
              <Row k="Subtotal" v={pricing ? formatINR(pricing.subtotal) : '—'} />
              {!!pricing?.discount && <Row k={`Discount${pricing.couponCode ? ` (${pricing.couponCode})` : ''}`} v={`− ${formatINR(pricing.discount)}`} accent />}
              <Row k="Shipping" v={pricing ? (pricing.shippingFee ? formatINR(pricing.shippingFee) : 'Free') : '—'} />
              {!!pricing?.codFee && <Row k="Cash on delivery fee" v={formatINR(pricing.codFee)} />}
              <div className="flex items-baseline justify-between border-t border-sand pt-4"><dt className="font-medium text-ink">Total</dt><dd className="font-display text-3xl text-ink">{pricing ? formatINR(pricing.total) : '—'}</dd></div>
              {!!pricing?.tax && <p className="text-right text-xs text-muted-foreground">Includes {formatINR(pricing.tax)} GST</p>}
              {!!pricing?.freeShippingRemaining && <p className="rounded-lg bg-sand/60 px-3 py-2 text-xs text-ink-soft">Add {formatINR(pricing.freeShippingRemaining)} more for free shipping</p>}
            </dl>

            {banner && <p role="alert" className="mt-5 rounded-xl bg-terracotta-50 px-4 py-3 text-sm text-terracotta-700">{banner}</p>}
            <button type="submit" disabled={placing || quoting || !pricing?.lines.length || (method === 'cashfree' && !sdkReady)} className="btn-primary mt-6 w-full py-4">
              {placing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {method === 'cod' ? `Place order · ${pricing ? formatINR(pricing.total) : ''}` : `Pay securely · ${pricing ? formatINR(pricing.total) : ''}`}
            </button>
            <ul className="mt-5 space-y-1.5 text-xs text-muted-foreground">
              <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-sage-600" /> We never see or store your card or UPI details</li>
              {returnsDays > 0 && <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-sage-600" /> {returnsDays}-day easy returns</li>}
            </ul>
          </div>
        </aside>
      </form>
    </>
  );
}

function Row({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return <div className="flex justify-between"><dt className="text-ink-soft">{k}</dt><dd className={cn('tabular-nums', accent ? 'text-sage-700' : 'text-ink')}>{v}</dd></div>;
}

function PayOption({ checked, disabled, onSelect, icon, title, sub }: { checked: boolean; disabled?: boolean; onSelect: () => void; icon: React.ReactNode; title: string; sub: string }) {
  return (
    <label className={cn('flex cursor-pointer items-center gap-4 rounded-2xl border p-5 transition-all', checked ? 'border-ink bg-ivory shadow-card' : 'border-sand hover:border-ink/30', disabled && 'cursor-not-allowed opacity-50')}>
      <input type="radio" name="method" checked={checked} disabled={disabled} onChange={onSelect} className="h-4 w-4 accent-ink" />
      <span className={cn('flex h-10 w-10 items-center justify-center rounded-full', checked ? 'bg-ink text-ivory' : 'bg-sand text-ink-soft')}>{icon}</span>
      <span><span className="block font-medium text-ink">{title}</span><span className="block text-xs text-muted-foreground">{sub}</span></span>
    </label>
  );
}
