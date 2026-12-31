'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Mail } from 'lucide-react';
import { api, errorMessage } from '@/lib/admin-client';
import { Button } from '@/components/admin/ui/Button';
import { Field, Input } from '@/components/admin/ui/Form';
import { LogoSlot } from '@/components/admin/layout/LogoSlot';

function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get('next');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api('/auth/login', { method: 'POST', body: { email, password } });
      // only allow internal admin paths as redirect targets
      router.replace(next && next.startsWith('/admin') && !next.startsWith('//') ? next : '/admin');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Email" htmlFor="email">
        <Input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} leftIcon={<Mail className="h-4 w-4" />} className="h-11" />
      </Field>
      <Field label="Password" htmlFor="password">
        <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} leftIcon={<Lock className="h-4 w-4" />} className="h-11" />
      </Field>
      {error && <p role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger">{error}</p>}
      <Button type="submit" size="lg" className="w-full" loading={loading} disabled={!email || !password}>Sign in</Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-ink lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(168,131,74,0.35),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(181,96,63,0.25),transparent_50%)]" />
        <p className="relative text-[11px] font-semibold uppercase tracking-[0.3em] text-brass-300">Huez Living · Admin</p>
        <div className="relative">
          <p className="font-display text-display-md font-medium leading-tight text-ivory">Every home has a hue.<br /><span className="italic text-brass-300">Run yours beautifully.</span></p>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-stone-400">Orders, products, collections, journal, city pages and leads — all in one calm place.</p>
        </div>
        <p className="relative text-xs text-stone-500">© {new Date().getFullYear()} Huez Living</p>
      </section>
      <section className="flex items-center justify-center bg-paper px-6 py-12">
        <div className="w-full max-w-sm animate-scale-in">
          <LogoSlot />
          <h1 className="mt-8 font-display text-3xl font-semibold text-ink">Welcome back</h1>
          <p className="mb-8 mt-1.5 text-sm text-muted-foreground">Sign in to manage your store.</p>
          <Suspense><LoginForm /></Suspense>
        </div>
      </section>
    </main>
  );
}
