import type { CurrencyCode } from "./product";

export type CouponType = "percent" | "fixed" | "free-shipping";

export interface Coupon {
  id: string;
  /** Uppercase and unique. */
  code: string;
  type: CouponType;
  /** Percent (0–100) or a fixed amount in `currency`; ignored for free shipping. */
  value: number;
  /** Required for fixed amounts: the coupon only applies to orders in this currency. */
  currency?: CurrencyCode;
  /** Minimum subtotal per currency; a currency without an entry has no minimum. */
  minOrderAmount?: Partial<Record<CurrencyCode, number>>;
  expiresAt?: string;
  usageLimit?: number;
  usageCount: number;
  active: boolean;
}

export type UpsertCouponRequest = Omit<Coupon, "id" | "usageCount">;

/** The part of a coupon the cart keeps to price itself; re-validated when the order is placed. */
export type AppliedCoupon = Pick<Coupon, "code" | "type" | "value" | "currency" | "minOrderAmount">;

export type CouponRejection =
  | "not_found"
  | "inactive"
  | "expired"
  | "used_up"
  | "wrong_currency"
  | "below_minimum";

export type CouponCheck =
  | { ok: true; coupon: AppliedCoupon }
  | { ok: false; reason: CouponRejection; minimum?: number };

export class CouponError extends Error {
  constructor(
    public code: "code_taken" | "not_found",
    message: string,
  ) {
    super(message);
    this.name = "CouponError";
  }
}
