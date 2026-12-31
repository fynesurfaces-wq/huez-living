'use client';

import { useState } from 'react';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

type Status = 'idle' | 'sending' | 'done' | 'error';

async function send(data: Record<string, string>) {
  const res = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error?.message || 'Something went wrong. Please try again.');
}

/** Hidden field bots fill and humans never see. */
const Honeypot = () => (
  <div aria-hidden className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
    <label>Leave empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
  </div>
);

export function NewsletterForm({ dark }: { dark?: boolean }) {
  const path = usePathname();
  const [status, setStatus] = useState<Status>('idle');
  const [msg, setMsg] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (f.website) return;
    setStatus('sending');
    try { await send({ type: 'newsletter', email: f.email, sourcePage: path }); setStatus('done'); }
    catch (err) { setStatus('error'); setMsg((err as Error).message); }
  }
  if (status === 'done') return <p className={cn('flex items-center gap-2 text-sm', dark ? 'text-brass-300' : 'text-sage-700')}><Check className="h-4 w-4" /> You&apos;re on the list — welcome to Huez.</p>;
  return (
    <form onSubmit={submit} className="relative" noValidate>
      <Honeypot />
      <label htmlFor="nl-email" className="sr-only">Email address</label>
      <div className={cn('flex items-center border-b pb-2 transition-colors focus-within:border-brass', dark ? 'border-stone-600' : 'border-ink/30')}>
        <input id="nl-email" name="email" type="email" required maxLength={254} autoComplete="email" placeholder="Your email address" className={cn('w-full bg-transparent py-2 text-sm focus:outline-none', dark ? 'text-ivory placeholder:text-stone-500' : 'text-ink placeholder:text-muted-foreground')} />
        <button type="submit" aria-label="Subscribe" disabled={status === 'sending'} className={cn('rounded-full p-2 transition-colors', dark ? 'text-brass-300 hover:text-ivory' : 'text-brass hover:text-ink')}>
          {status === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
        </button>
      </div>
      {status === 'error' && <p role="alert" className="mt-2 text-xs text-terracotta-300">{msg}</p>}
    </form>
  );
}

const field = 'w-full rounded-xl border border-sand bg-white px-4 py-3 text-sm text-ink placeholder:text-stone-400 transition focus:border-brass focus:outline-none focus:ring-4 focus:ring-brass/10';

export function ContactForm() {
  const path = usePathname();
  const [status, setStatus] = useState<Status>('idle');
  const [msg, setMsg] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (f.website) return;
    if (!f.email && !f.phone) { setStatus('error'); setMsg('Please give us an email or a phone number.'); return; }
    setStatus('sending');
    try {
      await send({ type: f.type || 'contact', name: f.name, ...(f.email && { email: f.email }), ...(f.phone && { phone: f.phone }), city: f.city, message: f.message, sourcePage: path });
      setStatus('done');
    } catch (err) { setStatus('error'); setMsg((err as Error).message); }
  }
  if (status === 'done') return (
    <div className="rounded-2xl bg-sage-50 p-8 text-center">
      <Check className="mx-auto h-8 w-8 text-sage-600" />
      <p className="mt-3 font-display text-2xl text-ink">Thank you — we&apos;ve got your message.</p>
      <p className="mt-1 text-sm text-ink-soft">Our team will reply within one working day.</p>
    </div>
  );
  return (
    <form onSubmit={submit} className="relative grid gap-4 sm:grid-cols-2" noValidate>
      <Honeypot />
      <label className="sm:col-span-2"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">I&apos;m writing about</span>
        <select name="type" className={field}><option value="contact">A question or order</option><option value="bulk">Bulk / corporate / interior project</option><option value="callback">Please call me back</option></select>
      </label>
      <label><span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">Name</span><input name="name" required maxLength={100} autoComplete="name" className={field} /></label>
      <label><span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">City</span><input name="city" maxLength={60} autoComplete="address-level2" className={field} /></label>
      <label><span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">Email</span><input name="email" type="email" maxLength={254} autoComplete="email" className={field} /></label>
      <label><span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">Mobile</span><input name="phone" type="tel" inputMode="tel" maxLength={16} autoComplete="tel" placeholder="10-digit mobile" className={field} /></label>
      <label className="sm:col-span-2"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">Message</span><textarea name="message" rows={5} maxLength={3000} className={field} /></label>
      {status === 'error' && <p role="alert" className="text-sm text-terracotta sm:col-span-2">{msg}</p>}
      <div className="sm:col-span-2"><button type="submit" className="btn-primary" disabled={status === 'sending'}>{status === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Send message</button></div>
    </form>
  );
}
