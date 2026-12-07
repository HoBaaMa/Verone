import { useId, useState } from "react";
import { ChevronDown, Tag, X } from "lucide-react";
import type { CouponRejection, CurrencyCode } from "@/types";
import { couponService } from "@/services";
import { useCartStore } from "@/store/cartStore";
import { useLocale } from "@/store/localeStore";
import { useMoney } from "@/lib/money";
import { useT } from "@/i18n/useT";
import { cn } from "@/lib/cn";
import { applicability } from "../lib/coupons";

/**
 * Collapsible "Have a promo code?" field. Validates with `CouponService` and
 * keeps the applied code in the cart; shows why an applied code stopped applying.
 */
export function PromoCodeField({ subtotal, className }: { subtotal: number; className?: string }) {
  const { m, fmt } = useT();
  const p = m.promo;
  const money = useMoney();
  const { currency } = useLocale();
  const coupon = useCartStore((s) => s.coupon);
  const applyCoupon = useCartStore((s) => s.applyCoupon);
  const removeCoupon = useCartStore((s) => s.removeCoupon);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [checking, setChecking] = useState(false);
  const id = useId();

  const message = (reason: CouponRejection, minimum?: number, couponCurrency?: CurrencyCode) => {
    switch (reason) {
      case "not_found":
        return p.notFound;
      case "below_minimum":
        return fmt(p.below_minimum, { amount: money(Math.max(0, (minimum ?? 0) - subtotal)) });
      case "wrong_currency":
        return fmt(p.wrong_currency, { currency: couponCurrency ?? "" });
      default:
        return p[reason];
    }
  };

  const submit = async () => {
    if (!code.trim()) return;
    setChecking(true);
    setError(undefined);
    try {
      const result = await couponService.validateCoupon(code, { subtotal, currency });
      if (result.ok) {
        applyCoupon(result.coupon);
        setCode("");
        setOpen(false);
      } else {
        const found = result.reason === "wrong_currency" ? (currency === "EGP" ? "USD" : "EGP") : undefined;
        setError(message(result.reason, result.minimum, found));
      }
    } finally {
      setChecking(false);
    }
  };

  if (coupon) {
    const fit = applicability(coupon, subtotal, currency);
    const summary =
      coupon.type === "percent"
        ? fmt(p.percentOff, { value: coupon.value })
        : coupon.type === "fixed"
          ? fmt(p.amountOff, { amount: money(coupon.value) })
          : p.shippingOff;
    return (
      <div className={className}>
        <div className="flex items-center justify-between gap-3 rounded-xl bg-cream-100 py-2 ps-3 pe-1.5">
          <span className="flex min-w-0 items-center gap-2 text-[13px]">
            <Tag className="size-3.5 shrink-0 text-cocoa-700" strokeWidth={2} aria-hidden />
            <span dir="ltr" className="font-semibold tracking-wide">
              {coupon.code}
            </span>
            <span className="truncate text-taupe-600">· {summary}</span>
          </span>
          <button
            type="button"
            onClick={removeCoupon}
            aria-label={fmt(p.remove, { code: coupon.code })}
            className="grid size-7 shrink-0 place-items-center rounded-full text-taupe-600 transition-colors hover:bg-cream-200 hover:text-cocoa-900"
          >
            <X className="size-3.5" />
          </button>
        </div>
        {fit !== true && (
          <p className="mt-1.5 text-[12px] text-sale" role="status">
            {message(fit.reason, fit.minimum, coupon.currency)}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        className="flex items-center gap-1.5 text-[13px] font-medium text-cocoa-900 underline-offset-4 hover:underline"
      >
        <Tag className="size-3.5" strokeWidth={1.75} aria-hidden />
        {p.toggle}
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div id={id} className="mt-2.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              void submit();
            }}
            className="flex gap-2"
          >
            <label htmlFor={`${id}-input`} className="sr-only">
              {p.label}
            </label>
            <input
              id={`${id}-input`}
              dir="ltr"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setError(undefined);
              }}
              placeholder={p.placeholder}
              autoComplete="off"
              autoCapitalize="characters"
              aria-invalid={!!error}
              aria-describedby={error ? `${id}-error` : undefined}
              className={cn(
                "h-10 min-w-0 flex-1 rounded-xl border bg-white px-3 text-[13.5px] font-medium tracking-wide uppercase outline-none transition-colors placeholder:font-normal placeholder:tracking-normal placeholder:normal-case placeholder:text-taupe-500 focus:border-cocoa-900 rtl:placeholder-shown:[direction:rtl]",
                error ? "border-sale" : "border-cream-200",
              )}
            />
            <button
              type="submit"
              disabled={checking || !code.trim()}
              className="h-10 shrink-0 rounded-xl bg-cocoa-900 px-4 text-[13px] font-medium text-white transition-colors hover:bg-cocoa-700 disabled:opacity-50"
            >
              {checking ? p.applying : p.apply}
            </button>
          </form>
          {error && (
            <p id={`${id}-error`} className="mt-1.5 text-[12px] text-sale" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
