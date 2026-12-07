import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { syncAcrossTabs } from "./syncTabs";
import type { Coupon } from "@/types";

const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

export const seedCoupons = (): Coupon[] => [
  {
    id: "c-welcome15",
    code: "WELCOME15",
    type: "percent",
    value: 15,
    usageCount: 214,
    active: true,
  },
  {
    id: "c-freeship",
    code: "FREESHIP",
    type: "free-shipping",
    value: 0,
    usageLimit: 500,
    usageCount: 132,
    active: true,
  },
  {
    id: "c-cairo100",
    code: "CAIRO100",
    type: "fixed",
    value: 100,
    currency: "EGP",
    minOrderAmount: { EGP: 1000 },
    expiresAt: inDays(45),
    usageLimit: 300,
    usageCount: 87,
    active: true,
  },
  {
    id: "c-blackfriday25",
    code: "BLACKFRIDAY25",
    type: "percent",
    value: 25,
    minOrderAmount: { USD: 40, EGP: 1500 },
    expiresAt: inDays(-12),
    usageLimit: 1000,
    usageCount: 1000,
    active: false,
  },
];

interface CouponState {
  coupons: Coupon[];
  save: (coupon: Coupon) => void;
  remove: (id: string) => void;
  redeem: (code: string) => void;
  reset: () => void;
}

export const useCouponStore = create<CouponState>()(
  persist(
    (set) => ({
      coupons: seedCoupons(),
      save: (coupon) =>
        set((s) => ({
          coupons: s.coupons.some((c) => c.id === coupon.id)
            ? s.coupons.map((c) => (c.id === coupon.id ? coupon : c))
            : [coupon, ...s.coupons],
        })),
      remove: (id) => set((s) => ({ coupons: s.coupons.filter((c) => c.id !== id) })),
      redeem: (code) =>
        set((s) => ({
          coupons: s.coupons.map((c) =>
            c.code === code ? { ...c, usageCount: c.usageCount + 1 } : c,
          ),
        })),
      reset: () => set({ coupons: seedCoupons() }),
    }),
    { name: "verone-coupons", version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

syncAcrossTabs("verone-coupons", useCouponStore);
