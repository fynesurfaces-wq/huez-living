/** Plain, serialisable shapes the storefront renders (ids are strings). */
export interface Img { url: string; alt?: string }
export interface Seo { title?: string; description?: string }

export interface StoreSettings {
  storeName: string;
  tagline?: string;
  logo?: Img | null;
  announcement?: string;
  contact: { email?: string; phone?: string; whatsapp?: string; address?: string };
  legalName?: string;
  gstin?: string;
  social: { instagram?: string; facebook?: string; pinterest?: string; youtube?: string };
  shipping: { flatRate: number; freeAbove: number };
  cod: { enabled: boolean; fee: number; maxOrder: number };
  tax: { pricesIncludeTax: boolean; defaultRate: number };
  returns: { windowDays: number };
  seo: Seo;
}

export interface MenuCategory { _id: string; name: string; slug: string; image?: Img; intro?: string; children: { _id: string; name: string; slug: string }[] }

export interface ProductCard {
  _id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  images: Img[];
  stock: number;
  variants?: { stock: number; price: number }[];
  isNewArrival?: boolean;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isMostSold?: boolean;
  rating?: { avg: number; count: number };
  category?: { _id?: string; name: string; slug: string } | null;
}

export interface Variant { _id: string; name: string; sku: string; price: number; compareAtPrice?: number | null; stock: number; image?: Img }
export interface ProductFull extends ProductCard {
  sku: string;
  shortDescription?: string;
  description?: string;
  highlights: string[];
  attributes: { name: string; value: string }[];
  variants: Variant[];
  tags: string[];
  gstRate?: number;
  weightGrams?: number;
  dimensionsCm?: { l?: number; w?: number; h?: number };
  seo?: Seo;
  updatedAt?: string;
}

export interface CategoryFull { _id: string; name: string; slug: string; h1?: string; intro?: string; description?: string; image?: Img; seo?: Seo; parent?: { name: string; slug: string } | null; children: { _id: string; name: string; slug: string }[] }

export interface Review { _id: string; name: string; rating: number; title?: string; body?: string; verifiedPurchase: boolean; createdAt: string }
export interface Faq { q: string; a: string }

export interface BlogCard { _id: string; title: string; slug: string; excerpt?: string; cover?: Img; category?: string; publishedAt?: string; readingMinutes?: number; author?: string }
export interface BlogFull extends BlogCard { body?: string; tags: string[]; seo?: Seo; updatedAt?: string; relatedProducts: ProductCard[] }

export interface CityCard { _id: string; name: string; slug: string; state: string }
export interface CityFull extends CityCard {
  h1?: string;
  intro?: string;
  banner?: Img | null;
  delivery?: { minDays?: number; maxDays?: number; codAvailable?: boolean };
  sections: { heading: string; body: string }[];
  featuredCategories: { _id: string; name: string; slug: string; image?: Img; products: ProductCard[] }[];
  featuredProducts: ProductCard[];
  seo?: Seo;
  updatedAt?: string;
}

export interface ContentPage { _id: string; title: string; slug: string; intro?: string; body?: string; seo?: Seo; updatedAt?: string }

export type SortKey = 'featured' | 'new' | 'price-asc' | 'price-desc';
export interface CollectionQuery { sort: SortKey; min?: number; max?: number; inStock?: boolean; page: number }
