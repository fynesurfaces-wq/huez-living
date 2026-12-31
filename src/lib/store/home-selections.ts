import type { ProductCard } from './types';

export type HomeSelections = {
  featured: ProductCard[];
  fresh: ProductCard[];
  bestSellers: ProductCard[];
  mostSold: ProductCard[];
};

/** Each section uses its own saved switch, independently of the other sections. */
export function enabledHomeSelections(sections: HomeSelections): HomeSelections {
  const take = (products: ProductCard[], flag: 'isFeatured' | 'isNewArrival' | 'isBestSeller' | 'isMostSold') => {
    const seen = new Set<string>();
    return products.filter((product) => {
      if (product[flag] !== true || seen.has(String(product._id))) return false;
      seen.add(String(product._id));
      return true;
    });
  };
  const mostSold = take(sections.mostSold, 'isMostSold');
  const bestSellers = take(sections.bestSellers, 'isBestSeller');
  const fresh = take(sections.fresh, 'isNewArrival');
  const featured = take(sections.featured, 'isFeatured');
  return { featured, fresh, bestSellers, mostSold };
}
