import Image from 'next/image';
import Link from 'next/link';
import type { ProductCard as Card } from '@/lib/store/types';
import { Price } from './Price';

export function ProductCard({ p, priority, sizes = '(min-width:1280px) 22vw, (min-width:768px) 30vw, 46vw' }: { p: Card; priority?: boolean; sizes?: string }) {
  const stock = p.variants?.length ? p.variants.reduce((n, v) => n + v.stock, 0) : p.stock;
  const from = p.variants?.length ? Math.min(...p.variants.map((v) => v.price)) : p.price;
  const [a, b] = p.images;
  return (
    <Link href={`/products/${p.slug}`} className="group block focus-visible:outline-offset-4">
      <div className="product-card-media relative aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-sand">
        {a ? (
          <>
            <Image src={a.url} alt={a.alt || p.name} fill sizes={sizes} priority={priority} className="object-cover transition-transform duration-[1.2s] ease-premium group-hover:scale-[1.06]" />
            {b && <Image src={b.url} alt="" aria-hidden fill sizes={sizes} className="object-cover opacity-0 transition-opacity duration-700 ease-premium group-hover:opacity-100" />}
          </>
        ) : (
          <div className="flex h-full items-center justify-center font-display text-4xl text-brass-300">{p.name.slice(0, 1)}</div>
        )}
        {/* <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {stock === 0 && <span className="rounded-full bg-ink/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ivory backdrop-blur">Sold out</span>}
          {stock > 0 && p.compareAtPrice && p.compareAtPrice > p.price && <span className="rounded-full bg-terracotta px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white">Sale</span>}
          {stock > 0 && p.isNewArrival && <span className="rounded-full bg-ivory/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink backdrop-blur">New</span>}
        </div> */}
        <span className="absolute inset-x-3 bottom-3 translate-y-3 rounded-full bg-ivory/95 py-2.5 text-center text-xs font-semibold uppercase tracking-[0.16em] text-ink opacity-0 shadow-pop backdrop-blur transition-all duration-500 ease-premium group-hover:translate-y-0 group-hover:opacity-100">
          {stock === 0 ? 'View details' : 'Shop now'}
        </span>
      </div>
      <div className="mt-4 space-y-1 px-0.5">
        {p.category && <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{p.category.name}</p>}
        <h3 className="font-display text-[1.2rem] font-medium leading-snug text-ink transition-colors group-hover:text-brass">{p.name}</h3>
        <div className="flex items-center gap-1 text-sm">
          {p.variants?.length ? <span className="text-xs text-muted-foreground">From</span> : null}
          <Price price={from} compareAt={p.variants?.length ? null : p.compareAtPrice} size="sm" />
        </div>
      </div>
    </Link>
  );
}
