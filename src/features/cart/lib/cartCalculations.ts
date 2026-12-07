import type {
  AppliedCoupon,
  CartItem,
  CartTotals,
  CheckoutTotals,
  CurrencyCode,
  DeliveryMethod,
} from "@/types";
import { EXPRESS_RATES } from "@/config/checkout";
import { pricePoint } from "@/lib/pricing";
import { couponEffect } from "./coupons";

interface ShippingRule {
  /** Subtotal at or above which shipping is free. */
  freeOver: number;
  flatRate: number;
}

/** Shipping is merchandised per currency, like product prices. */
export const SHIPPING_RULES: Record<CurrencyCode, ShippingRule> = {
  USD: { freeOver: 50, flatRate: 6 },
  EGP: { freeOver: 1500, flatRate: 60 },
};

export function calculateCartTotals(
  items: CartItem[],
  currency: CurrencyCode = "USD",
  coupon?: AppliedCoupon | null,
): CartTotals {
  const rule = SHIPPING_RULES[currency];
  let subtotal = 0;
  let savings = 0;
  let itemCount = 0;
  for (const item of items) {
    const { price, compareAtPrice } = pricePoint(item.prices, currency);
    itemCount += item.quantity;
    subtotal += price * item.quantity;
    savings += ((compareAtPrice ?? price) - price) * item.quantity;
  }
  subtotal = round(subtotal);
  const { discount, freeShipping } = couponEffect(coupon, subtotal, currency);
  const applied = discount > 0 || freeShipping;
  const shipping = freeShipping || subtotal === 0 || subtotal >= rule.freeOver ? 0 : rule.flatRate;
  return {
    itemCount,
    subtotal,
    savings: round(savings),
    discount,
    couponCode: applied ? coupon!.code : undefined,
    shipping,
    total: round(subtotal - discount + shipping),
    // The free-shipping threshold is measured on the subtotal before promo discounts.
    amountToFreeShipping: freeShipping ? 0 : Math.max(0, round(rule.freeOver - subtotal)),
  };
}

const round = (value: number) => Math.round(value * 100) / 100;

/** Fee for a delivery method: standard follows the free-shipping rule; express is a flat premium. */
export function deliveryFee(
  subtotal: number,
  currency: CurrencyCode,
  method: DeliveryMethod,
  /** A free-shipping promo waives standard delivery; express keeps its premium. */
  freeShipping = false,
): number {
  if (method === "express") return EXPRESS_RATES[currency];
  const rule = SHIPPING_RULES[currency];
  return freeShipping || subtotal === 0 || subtotal >= rule.freeOver ? 0 : rule.flatRate;
}

export function calculateCheckoutTotals(
  items: CartItem[],
  currency: CurrencyCode,
  method: DeliveryMethod,
  coupon?: AppliedCoupon | null,
): CheckoutTotals {
  const base = calculateCartTotals(items, currency, coupon);
  const freeShipping = couponEffect(coupon, base.subtotal, currency).freeShipping;
  const fee = deliveryFee(base.subtotal, currency, method, freeShipping);
  // Express with a free-shipping code: the code no longer changes the price, so don't claim it.
  const couponCode = base.discount > 0 || (freeShipping && method === "standard") ? base.couponCode : undefined;
  return {
    ...base,
    couponCode,
    shipping: fee,
    deliveryFee: fee,
    total: round(base.subtotal - base.discount + fee),
  };
}
