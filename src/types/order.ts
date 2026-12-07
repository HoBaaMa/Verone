import type { CartItem, CartTotals } from "./cart";
import type { CurrencyCode } from "./product";

export type DeliveryMethod = "standard" | "express";
export type PaymentMethod = "cod" | "card" | "valu" | "contact";

/** Card, valU and Contact settle up front; cash on delivery is collected by the courier. */
export type PaymentStatus = "unpaid" | "paid" | "refunded";

export interface CheckoutContact {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  newsletter: boolean;
}

/** Region-aware address. Egypt uses governorate + building details; the US uses state + ZIP. */
export interface ShippingAddress {
  country: "EG" | "US";
  /** Governorate (EG) or state (US). */
  region: string;
  city: string;
  street: string;
  /** EG: building / floor / apartment. US: apartment, suite (optional). */
  details: string;
  /** US ZIP code; unused for Egypt. */
  postalCode: string;
  landmark: string;
}

export interface PaymentDetails {
  method: PaymentMethod;
  /** Instalment term in months (valU / Contact). */
  installmentMonths?: number;
  /** Last four digits only; full card data never leaves the form. */
  cardLast4?: string;
}

export interface PlaceOrderRequest {
  items: CartItem[];
  currency: CurrencyCode;
  contact: CheckoutContact;
  address: ShippingAddress;
  delivery: DeliveryMethod;
  payment: PaymentDetails;
  note: string;
  /** Promo code entered at checkout; re-validated and counted when the order is placed. */
  couponCode?: string;
}

export interface CheckoutTotals extends CartTotals {
  deliveryFee: number;
}

export interface Order extends PlaceOrderRequest {
  id: string;
  /** Human-friendly reference, e.g. "VR-24817". */
  number: string;
  createdAt: string;
  totals: CheckoutTotals;
  estimatedDelivery: { from: string; to: string };
  /** Set when the order is created; absent on orders saved before payment tracking. */
  paymentStatus?: PaymentStatus;
}

export interface StockShortage {
  productId: string;
  requested: number;
  available: number;
}

/** Rejected order placement, e.g. a line asks for more units than are on hand. */
export class OrderError extends Error {
  constructor(
    public code: "insufficient_stock" | "coupon_invalid",
    public shortages: StockShortage[] = [],
    message = code === "coupon_invalid" ? "The promo code can no longer be used." : "Some items exceed available stock.",
  ) {
    super(message);
    this.name = "OrderError";
  }
}
