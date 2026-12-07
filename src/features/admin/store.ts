import { useEffect, useMemo, useState } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { PaymentStatus } from "@/types";
import {
  initialPaymentStatus,
  ORDERS_CHANGED_EVENT,
  ORDERS_STORAGE_KEY,
  readOrders,
} from "@/services/mock/mockOrderService";
import { useInventoryStore } from "@/store/inventoryStore";
import { generateSeedOrders } from "./data/seedOrders";
import type { AdminOrder, CurrencyFilter, OrderStatus, StatusEvent } from "./types";

/* ---------- Session ---------- */

export const DEMO_ADMIN = {
  name: "Layla Mansour",
  email: "admin@verone.store",
  password: "verone2026",
};

interface AdminSessionState {
  admin: { name: string; email: string } | null;
  signIn: (email: string, password: string) => boolean;
  signOut: () => void;
}

/** Demo-only admin gate stored in localStorage; not real security. */
export const useAdminSession = create<AdminSessionState>()(
  persist(
    (set) => ({
      admin: null,
      signIn: (email, password) => {
        const ok =
          email.trim().toLowerCase() === DEMO_ADMIN.email && password === DEMO_ADMIN.password;
        if (ok) set({ admin: { name: DEMO_ADMIN.name, email: DEMO_ADMIN.email } });
        return ok;
      },
      signOut: () => set({ admin: null }),
    }),
    { name: "verone-admin-session", storage: createJSONStorage(() => localStorage) },
  ),
);

/* ---------- UI preferences ---------- */

interface AdminUiState {
  currency: CurrencyFilter;
  collapsed: boolean;
  mobileNavOpen: boolean;
  /** Order number shown in the detail drawer. */
  openOrder: string | null;
  setCurrency: (currency: CurrencyFilter) => void;
  toggleCollapsed: () => void;
  setMobileNav: (open: boolean) => void;
  showOrder: (number: string | null) => void;
}

export const useAdminUi = create<AdminUiState>()(
  persist(
    (set) => ({
      currency: "ALL",
      collapsed: false,
      mobileNavOpen: false,
      openOrder: null,
      setCurrency: (currency) => set({ currency }),
      toggleCollapsed: () => set((s) => ({ collapsed: !s.collapsed })),
      setMobileNav: (mobileNavOpen) => set({ mobileNavOpen }),
      showOrder: (openOrder) => set({ openOrder }),
    }),
    {
      name: "verone-admin-ui",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ currency: s.currency, collapsed: s.collapsed }),
    },
  ),
);

/* ---------- Orders ---------- */

interface OrderOverride {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  timeline: StatusEvent[];
}

interface OrderOverridesState {
  /** Status and payment changes made in the dashboard, keyed by order number. */
  overrides: Record<string, OrderOverride>;
  /**
   * Moves an order to `status`. Cancelling returns its units to stock (and
   * re-opening a cancelled order reserves them again); delivering a COD order
   * marks it paid, and cancelling a paid order refunds it.
   */
  setStatus: (order: AdminOrder, status: OrderStatus) => void;
  /** Manual payment override from the order drawer. */
  setPaymentStatus: (order: AdminOrder, paymentStatus: PaymentStatus) => void;
}

export const useOrderOverrides = create<OrderOverridesState>()(
  persist(
    (set, get) => ({
      overrides: {},
      setStatus: (order, status) => {
        // Read the latest saved state so a stale `order` can never restore stock twice.
        const current: OrderOverride = get().overrides[order.number] ?? order;
        if (current.status === status) return;
        const at = new Date().toISOString();
        const timeline: StatusEvent[] = [...current.timeline, { status, at }];
        let paymentStatus = current.paymentStatus;
        if (status === "delivered" && order.payment.method === "cod" && paymentStatus === "unpaid")
          paymentStatus = "paid";
        else if (status === "cancelled" && paymentStatus === "paid") paymentStatus = "refunded";
        if (paymentStatus !== current.paymentStatus)
          timeline.push({ status, at, payment: paymentStatus });

        const inventory = useInventoryStore.getState();
        if (status === "cancelled") inventory.adjust(order.items, 1);
        else if (current.status === "cancelled") inventory.adjust(order.items, -1);

        set((s) => ({
          overrides: { ...s.overrides, [order.number]: { status, paymentStatus, timeline } },
        }));
      },
      setPaymentStatus: (order, paymentStatus) => {
        const current: OrderOverride = get().overrides[order.number] ?? order;
        if (current.paymentStatus === paymentStatus) return;
        const timeline: StatusEvent[] = [
          ...current.timeline,
          { status: current.status, at: new Date().toISOString(), payment: paymentStatus },
        ];
        set((s) => ({
          overrides: {
            ...s.overrides,
            [order.number]: { status: current.status, paymentStatus, timeline },
          },
        }));
      },
    }),
    {
      name: "verone-admin-orders",
      version: 2,
      storage: createJSONStorage(() => localStorage),
      // v1 overrides predate payment tracking; drop them so payment and stock stay consistent.
      migrate: () => ({ overrides: {} }),
    },
  ),
);

const SEED_ORDERS = generateSeedOrders();

/** Storefront checkout orders, refreshed when one is placed in this or another tab. */
function useStorefrontOrders() {
  const [orders, setOrders] = useState(readOrders);
  useEffect(() => {
    const refresh = () => setOrders(readOrders());
    const sync = (e: StorageEvent) => e.key === ORDERS_STORAGE_KEY && refresh();
    window.addEventListener("storage", sync);
    window.addEventListener(ORDERS_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(ORDERS_CHANGED_EVENT, refresh);
    };
  }, []);
  return orders;
}

/** Every order, newest first: demo checkout orders plus seeded history, with dashboard status changes applied. */
export function useAdminOrders(): AdminOrder[] {
  const storefront = useStorefrontOrders();
  const overrides = useOrderOverrides((s) => s.overrides);
  return useMemo(() => {
    const live: AdminOrder[] = storefront.map((o) => ({
      ...o,
      status: "pending",
      paymentStatus: o.paymentStatus ?? initialPaymentStatus(o.payment.method),
      timeline: [{ status: "pending", at: o.createdAt }],
      source: "storefront",
    }));
    return [...live, ...SEED_ORDERS]
      .map((o) => (overrides[o.number] ? { ...o, ...overrides[o.number] } : o))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [storefront, overrides]);
}
