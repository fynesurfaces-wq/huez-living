import { cn } from '@/lib/utils';

/** Huez Living wordmark (Cormorant serif + brass italic "Living", "Home Decor" tagline). Upload an image in Admin → Settings → Logo to replace it. */
export function StoreLogo({ src, className, light }: { src?: string | null; className?: string; light?: boolean }) {
  if (src) return <img src={src} alt="Huez Living" className={cn('h-9 w-auto max-w-full object-contain', className)} />;
  return (
    <span className={cn('inline-flex flex-col items-center leading-none', className)}>
      <span className={cn('font-display text-[1.75rem] font-semibold tracking-tight', light ? 'text-ivory' : 'text-ink')}>
        Huez <span className={cn('font-medium italic', light ? 'text-brass-300' : 'text-brass')}>Living</span>
      </span>
      <span className={cn('mt-1 text-[8.5px] font-semibold uppercase tracking-[0.42em]', light ? 'text-stone-400' : 'text-muted-foreground')}>Home Decor</span>
    </span>
  );
}
