import { cn } from '@/lib/utils';

/**
 * Reserved logo position. Until the final logo is chosen, a typographic
 * placeholder shows. Once a logo is uploaded in Settings → Store, pass its URL.
 */
export function LogoSlot({ src, className, compact }: { src?: string | null; className?: string; compact?: boolean }) {
  if (src) return <img src={src} alt="Huez Living" className={cn('h-8 w-auto object-contain', className)} />;
  return (
    <span className={cn('inline-flex flex-col leading-none', className)} data-logo-placeholder>
      <span className="font-display text-[1.45rem] font-semibold tracking-tight text-ink">
        Huez <span className="font-medium italic text-brass">Living</span>
      </span>
      {!compact && <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">Admin</span>}
    </span>
  );
}
