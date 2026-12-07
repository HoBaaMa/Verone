import type { AppliedCoupon, Coupon, CouponCheck, CurrencyCode } from "@/types";

/** Whether a coupon can be used on a subtotal in `currency` right now. */
export function checkCoupon(
  coupon: Coupon | undefined,
  subtotal: number,
  currency: CurrencyCode,
  now = Date.now(),
): CouponCheck {
  if (!coupon) return { ok: false, reason: "not_found" };
  if (!coupon.active) return { ok: false, reason: "inactive" };
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < now)
    return { ok: false, reason: "expired" };
  if (coupon.usageLimit !== undefined && coupon.usageCount >= coupon.usageLimit)
    return { ok: false, reason: "used_up" };
  const applies = applicability(coupon, subtotal, currency);
  if (applies !== true) return applies;
  const { code, type, value, currency: c, minOrderAmount } = coupon;
  return { ok: true, coupon: { code, type, value, currency: c, minOrderAmount } };
}

/** Checks that only depend on the cart (currency, minimum), reused when the cart changes. */
export function applicability(
  coupon: AppliedCoupon,
  subtotal: number,
  currency: CurrencyCode,
): true | Extract<CouponCheck, { ok: false }> {
  if (coupon.type === "fixed" && coupon.currency && coupon.currency !== currency)
    return { ok: false, reason: "wrong_currency" };
  const minimum = coupon.minOrderAmount?.[currency];
  if (minimum !== undefined && subtotal < minimum)
    return { ok: false, reason: "below_minimum", minimum };
  return true;
}

const round = (value: number) => Math.round(value * 100) / 100;

/**
 * Discount off the subtotal and whether standard delivery is waived. A coupon
 * that no longer applies (cart dropped under the minimum, region switch) gives nothing.
 */
export function couponEffect(
  coupon: AppliedCoupon | null | undefined,
  subtotal: number,
  currency: CurrencyCode,
): { discount: number; freeShipping: boolean } {
  if (!coupon || subtotal <= 0 || applicability(coupon, subtotal, currency) !== true)
    return { discount: 0, freeShipping: false };
  if (coupon.type === "free-shipping") return { discount: 0, freeShipping: true };
  const raw = coupon.type === "percent" ? (subtotal * coupon.value) / 100 : coupon.value;
  return { discount: round(Math.min(subtotal, raw)), freeShipping: false };
}
