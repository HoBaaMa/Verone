import { CouponError, type Coupon } from "@/types";
import type { AdminCouponService, CouponService } from "../contracts";
import { useCouponStore } from "@/store/couponStore";
import { checkCoupon } from "@/features/cart/lib/coupons";
import { withLatency } from "./latency";

export const normalizeCode = (code: string) => code.trim().toUpperCase().replace(/\s+/g, "");
export const findCoupon = (code: string) =>
  useCouponStore.getState().coupons.find((c) => c.code === normalizeCode(code));

export const mockCouponService: CouponService = {
  async validateCoupon(code, { subtotal, currency }) {
    return withLatency(checkCoupon(findCoupon(code), subtotal, currency), 350);
  },
};

function assertCodeFree(code: string, exceptId?: string) {
  if (useCouponStore.getState().coupons.some((c) => c.code === code && c.id !== exceptId))
    throw new CouponError("code_taken", `The code ${code} already exists.`);
}

export const mockAdminCouponService: AdminCouponService = {
  async listCoupons() {
    return withLatency(useCouponStore.getState().coupons, 60);
  },
  async createCoupon(input) {
    const code = normalizeCode(input.code);
    assertCodeFree(code);
    const coupon: Coupon = { ...input, code, id: `c-${Date.now().toString(36)}`, usageCount: 0 };
    useCouponStore.getState().save(coupon);
    return withLatency(coupon, 200);
  },
  async updateCoupon(id, input) {
    const current = useCouponStore.getState().coupons.find((c) => c.id === id);
    if (!current) throw new CouponError("not_found", "Coupon not found.");
    const code = normalizeCode(input.code);
    assertCodeFree(code, id);
    const coupon: Coupon = { ...input, code, id, usageCount: current.usageCount };
    useCouponStore.getState().save(coupon);
    return withLatency(coupon, 200);
  },
  async setCouponActive(id, active) {
    const current = useCouponStore.getState().coupons.find((c) => c.id === id);
    if (current) useCouponStore.getState().save({ ...current, active });
    return withLatency(undefined, 80);
  },
  async deleteCoupon(id) {
    useCouponStore.getState().remove(id);
    return withLatency(undefined, 150);
  },
};
