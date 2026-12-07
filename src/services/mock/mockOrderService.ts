import { OrderError, type Order, type PaymentMethod, type PaymentStatus } from "@/types";
import { stockShortages, useInventoryStore } from "@/store/inventoryStore";
import type { OrderService } from "../contracts";
import { DELIVERY_OPTIONS } from "@/config/checkout";
import { calculateCartTotals, calculateCheckoutTotals } from "@/features/cart/lib/cartCalculations";
import { checkCoupon } from "@/features/cart/lib/coupons";
import { useCouponStore } from "@/store/couponStore";
import { findCoupon } from "./mockCouponService";
import { withLatency } from "./latency";

export const ORDERS_STORAGE_KEY = "verone-orders";
const STORAGE_KEY = ORDERS_STORAGE_KEY;
/** Same-tab signal that the order list changed (the `storage` event only fires in other tabs). */
export const ORDERS_CHANGED_EVENT = "verone:orders-changed";

/** Cash on delivery is collected later; card and instalment providers settle up front. */
export const initialPaymentStatus = (method: PaymentMethod): PaymentStatus =>
  method === "cod" ? "unpaid" : "paid";

/** Orders placed through the demo checkout in this browser, newest first. */
export const readOrders = (): Order[] => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as Order[];
  } catch {
    return [];
  }
};

/** Adds business days (Mon–Fri) to a date. */
function addBusinessDays(from: Date, days: number) {
  const d = new Date(from);
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day !== 0 && day !== 6) added++;
  }
  return d.toISOString();
}

/** Demo order store in localStorage. Totals are recomputed here, as the API would. */
export const mockOrderService: OrderService = {
  async placeOrder(request) {
    // Never sell more than is on hand; the API would reject with 409 Conflict.
    const shortages = stockShortages(request.items);
    if (shortages.length) {
      await withLatency(null, 400);
      throw new OrderError("insufficient_stock", shortages);
    }
    // Re-check the promo code server-side: it may have expired or run out since it was applied.
    let coupon = null;
    if (request.couponCode) {
      const subtotal = calculateCartTotals(request.items, request.currency).subtotal;
      const check = checkCoupon(findCoupon(request.couponCode), subtotal, request.currency);
      if (!check.ok) {
        await withLatency(null, 400);
        throw new OrderError("coupon_invalid");
      }
      coupon = check.coupon;
    }
    const now = new Date();
    const [minDays, maxDays] = DELIVERY_OPTIONS.find((o) => o.id === request.delivery)!.days;
    const order: Order = {
      ...request,
      id: crypto.randomUUID(),
      number: `VR-${Math.floor(10000 + Math.random() * 90000)}`,
      createdAt: now.toISOString(),
      totals: calculateCheckoutTotals(request.items, request.currency, request.delivery, coupon),
      estimatedDelivery: { from: addBusinessDays(now, minDays), to: addBusinessDays(now, maxDays) },
      paymentStatus: initialPaymentStatus(request.payment.method),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify([order, ...readOrders()].slice(0, 20)));
    useInventoryStore.getState().adjust(request.items, -1);
    if (order.totals.couponCode) useCouponStore.getState().redeem(order.totals.couponCode);
    window.dispatchEvent(new Event(ORDERS_CHANGED_EVENT));
    return withLatency(order, 900);
  },
  async getOrder(number) {
    return withLatency(readOrders().find((o) => o.number === number) ?? null, 120);
  },
};
