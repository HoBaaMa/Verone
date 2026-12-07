import type { Order, PaymentStatus } from "@/types";

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface StatusEvent {
  /** Order status at the time of the event. */
  status: OrderStatus;
  at: string;
  /** Present when the event records a payment change rather than a status step. */
  payment?: PaymentStatus;
}

/** An order as the dashboard sees it: the placed order plus its fulfilment history. */
export interface AdminOrder extends Order {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  timeline: StatusEvent[];
  /** `storefront` orders were placed through the demo checkout in this browser. */
  source: "seed" | "storefront";
}

export type CurrencyFilter = "ALL" | "EGP" | "USD";
