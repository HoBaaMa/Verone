import type {
  Benefit,
  CollectionId,
  Concern,
  Formulation,
  PriceList,
  ProductTranslation,
  ProductType,
  SkinType,
} from "./product";

/** Copy edited per language in the dashboard. Image alt text lives on each image. */
export type AdminProductCopy = Omit<ProductTranslation, "imageAlts">;

export interface AdminProductImage {
  url: string;
  alt: { en: string; ar: string };
}

/**
 * A catalog product as managed in the dashboard: both languages at once plus
 * units on hand. The storefront receives a single-language `Product` derived from it.
 */
export interface AdminProduct {
  id: string;
  slug: string;
  brand: string;
  categorySlug: string;
  prices: PriceList;
  translations: { en: AdminProductCopy; ar: AdminProductCopy };
  images: AdminProductImage[];
  formulation: Formulation;
  productTypes: ProductType[];
  concerns: Concern[];
  skinTypes: SkinType[];
  benefits: Benefit[];
  /** Units on hand. */
  stock: number;
  /**
   * Manual availability switch. The storefront shows the product as in stock
   * only when this is on and `stock > 0`.
   */
  inStock: boolean;
  isBestSeller: boolean;
  isNew: boolean;
  rating: number;
  reviewCount: number;
  popularity: number;
  createdAt: string;
  updatedAt: string;
}

/** Fields the dashboard can write; ratings, popularity and timestamps are owned by the server. */
export type UpsertProductRequest = Omit<
  AdminProduct,
  "id" | "rating" | "reviewCount" | "popularity" | "createdAt" | "updatedAt"
>;

export type AdminStockFilter = "all" | "in" | "low" | "out";
export type AdminMerchFilter = "all" | "sale" | "best-seller" | "new";
export type AdminProductSort = "updated" | "best-selling" | "price-asc" | "price-desc" | "stock-asc";

export interface AdminProductQuery {
  /** Name (EN or AR), slug, id or brand. */
  search?: string;
  brand?: string;
  collection?: CollectionId;
  stock?: AdminStockFilter;
  merch?: AdminMerchFilter;
  sort?: AdminProductSort;
  page?: number;
  pageSize?: number;
}

export type BulkProductPatch = Partial<Pick<AdminProduct, "inStock" | "isBestSeller" | "isNew">> & {
  stock?: number;
};

/** At or below this many units (and above zero) the products list flags "Low stock". */
export const ADMIN_LOW_STOCK = 5;

export class ProductError extends Error {
  constructor(
    public code: "slug_taken" | "not_found",
    message: string,
  ) {
    super(message);
    this.name = "ProductError";
  }
}
