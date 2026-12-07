import type { PriceList, ProductTitles } from "./product";
import type { AppliedCoupon } from "./coupon";

/**
 * A cart line stores a snapshot of product data so the cart can render
 * without refetching the catalog. Prices are re-validated at checkout by the API.
 */
export interface CartItem {
  productId: string;
  slug: string;
  brand: string;
  name: string;
  subtitle: string;
  image: string;
  size: string;
  /** Names per language, snapshotted when added; falls back to `name`/`subtitle`/`size`. */
  titles?: ProductTitles;
  /** Unit prices per currency, snapshotted when added. */
  prices: PriceList;
  quantity: number;
}

/** Totals are expressed in the currency they were calculated for. */
export interface CartTotals {
  itemCount: number;
  subtotal: number;
  savings: number;
  /** Promo-code discount off the subtotal (0 when none applies). */
  discount: number;
  /** The code behind `discount` or free shipping, when one applies. */
  couponCode?: string;
  shipping: number;
  total: number;
  amountToFreeShipping: number;
}

export type { AppliedCoupon };
