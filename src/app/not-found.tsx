import Link from 'next/link';
import { StoreLogo } from '@/components/store/Logo';

/** Global 404 — self-contained (no database calls) so it always renders. */
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ivory px-6 py-24 text-center">
      <Link href="/" aria-label="Huez Living — home"><StoreLogo /></Link>
      <p className="eyebrow mt-16">404</p>
      <h1 className="mt-4 font-display text-display-lg font-medium text-ink">This corner is still <em className="italic text-brass">unstyled</em></h1>
      <p className="mt-5 max-w-md text-ink-soft">The page you&apos;re looking for has moved or never existed. Let&apos;s get you somewhere beautiful.</p>
      <div className="mt-10 flex flex-wrap justify-center gap-3"><Link href="/" className="btn-primary">Back home</Link><Link href="/collections" className="btn-outline">Shop collections</Link></div>
    </main>
  );
}
