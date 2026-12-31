import { cn, formatINR } from '@/lib/utils';

export function Price({ price, compareAt, className, size = 'md' }: { price: number; compareAt?: number | null; className?: string; size?: 'sm' | 'md' | 'lg' }) {
  const off = compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0;
  return (
    <span className={cn('inline-flex flex-wrap items-baseline gap-x-2', className)}>
      <span className={cn('font-medium text-ink tabular-nums', size === 'lg' && 'font-display text-3xl font-semibold', size === 'sm' && 'text-sm')}>{formatINR(price)}</span>
      {off > 0 && (
        <>
          <s className={cn('text-muted-foreground tabular-nums', size === 'lg' ? 'text-base' : 'text-xs')}>{formatINR(compareAt)}</s>
          <span className={cn('font-semibold text-terracotta', size === 'lg' ? 'text-sm' : 'text-[11px]')}>{off}% off</span>
        </>
      )}
    </span>
  );
}
