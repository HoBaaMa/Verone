import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { useAdminT } from "../i18n";
import type { CurrencyCode, PaymentStatus } from "@/types";
import { amountDir, formatAmount, initials } from "../lib";
import type { AdminOrder, OrderStatus } from "../types";

export function Card({
  className,
  children,
  as: Tag = "section",
}: {
  className?: string;
  children: ReactNode;
  as?: "section" | "div" | "article";
}) {
  return (
    <Tag
      className={cn(
        "rounded-[20px] border border-cream-200 bg-white shadow-[0_1px_2px_rgb(44_26_25/0.03),0_12px_32px_-20px_rgb(44_26_25/0.18)]",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({
  title,
  action,
  className,
}: {
  title: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-4 px-5 pt-5 sm:px-6", className)}>
      <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-cocoa-900">{title}</h2>
      {action}
    </div>
  );
}

const STATUS_TONE: Record<OrderStatus, string> = {
  pending: "bg-honey/12 text-[#9a6614] ring-honey/25",
  confirmed: "bg-cream-100 text-cocoa-700 ring-sand-300",
  processing: "bg-[#efe6f3] text-[#6a4a7c] ring-[#ddcbe6]",
  shipped: "bg-[#e6eef2] text-[#3c5f73] ring-[#cbdce5]",
  delivered: "bg-sage/12 text-[#3f6b3e] ring-sage/25",
  cancelled: "bg-sale/10 text-[#b8343a] ring-sale/25",
};

const STATUS_DOT: Record<OrderStatus, string> = {
  pending: "bg-honey",
  confirmed: "bg-cocoa-700",
  processing: "bg-[#8a63a0]",
  shipped: "bg-[#4f7d95]",
  delivered: "bg-sage",
  cancelled: "bg-sale",
};

export function StatusPill({ status, className }: { status: OrderStatus; className?: string }) {
  const { t } = useAdminT();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium ring-1 ring-inset",
        STATUS_TONE[status],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", STATUS_DOT[status])} aria-hidden />
      {t.status[status]}
    </span>
  );
}

export const statusDot = (status: OrderStatus) => STATUS_DOT[status];

/** Method badge; instalment plans show their term (e.g. "valU · 6 mo"). */
export function PaymentBadge({ order }: { order: AdminOrder }) {
  const { t, fmt } = useAdminT();
  const { method, installmentMonths } = order.payment;
  const financed = method === "valu" || method === "contact";
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-cream-200 bg-cream-50 px-2.5 py-1 text-[12px] font-medium text-cocoa-900">
      <span dir="ltr">{t.paymentMethod[method]}</span>
      {financed && (
        <span className="text-taupe-500">
          · {fmt(t.orders.months, { n: installmentMonths ?? 6 })}
        </span>
      )}
    </span>
  );
}

export const PAYMENT_TONE: Record<PaymentStatus, string> = {
  paid: "text-[#3f6b3e]",
  unpaid: "text-[#9a6614]",
  refunded: "text-[#b8343a]",
};

export function PaymentStatusText({ order }: { order: AdminOrder }) {
  const { t } = useAdminT();
  return (
    <span className={cn("text-[13px] font-medium", PAYMENT_TONE[order.paymentStatus])}>
      {t.paymentStatus[order.paymentStatus]}
    </span>
  );
}

/** Isolates LTR tokens (order numbers, codes) so they never reorder inside RTL text. */
export function Ltr({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <bdi dir="ltr" className={cn("tabular-nums", className)}>
      {children}
    </bdi>
  );
}

/** A formatted amount that keeps its symbol and sign in place in RTL layouts. */
export function Money({
  amount,
  currency,
  negative,
  className,
}: {
  amount: number;
  currency: CurrencyCode;
  /** Prefixes a minus sign inside the isolate, e.g. discounts. */
  negative?: boolean;
  className?: string;
}) {
  const { lang } = useAdminT();
  return (
    <bdi dir={amountDir(currency, lang)} className={cn("tabular-nums", className)}>
      {negative && "−"}
      {formatAmount(amount, currency, lang)}
    </bdi>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  size = "md",
}: {
  value: T;
  options: Array<{ value: T; label: ReactNode }>;
  onChange: (value: T) => void;
  label: string;
  size?: "sm" | "md";
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex items-center rounded-full border border-cream-200 bg-cream-50 p-0.5"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full font-medium tabular-nums transition-colors",
            size === "sm" ? "h-7 px-2.5 text-[12px]" : "h-8 px-3 text-[12.5px]",
            value === o.value
              ? "bg-cocoa-900 text-white shadow-sm"
              : "text-taupe-600 hover:text-cocoa-900",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-cream-200 text-[11px] font-semibold text-cocoa-700",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function Delta({ value }: { value: number }) {
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      dir="ltr"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full py-0.5 ps-1 pe-1.5 text-[11.5px] font-semibold tabular-nums",
        up ? "bg-sage/12 text-[#3f6b3e]" : "bg-sale/10 text-[#b8343a]",
      )}
    >
      <Icon className="size-3" strokeWidth={2.25} aria-hidden />
      {up ? "" : "−"}
      {Math.abs(value).toFixed(1)}%
    </span>
  );
}

/** Popover open state that closes on outside click and Escape. */
export function usePopover<T extends HTMLElement>(): [
  boolean,
  (open: boolean) => void,
  RefObject<T | null>,
] {
  const [open, setOpen] = useState(false);
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return [open, setOpen, ref];
}

export const popoverPanel =
  "absolute top-[calc(100%+8px)] z-50 origin-top rounded-2xl border border-cream-200 bg-white p-1.5 shadow-[0_24px_48px_-24px_rgb(44_26_25/0.35)] animate-page-in";

/** Pill select used in list filter bars; outlined in cocoa when a filter is active. */
export function FilterSelect<T extends string>({
  value,
  onChange,
  options,
  label,
  neutral = "all" as T,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string }>;
  label: string;
  /** Value that means "no filter" (drawn with the quiet border). */
  neutral?: T;
}) {
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={cn(
          "h-10 appearance-none rounded-full border bg-white ps-4 pe-9 text-[13px] font-medium outline-none transition-colors hover:border-sand-300 focus:border-sand-400",
          value === neutral ? "border-cream-200 text-cocoa-900" : "border-cocoa-900 text-cocoa-900",
        )}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute end-3.5 top-1/2 size-3.5 -translate-y-1/2 text-taupe-500" />
    </label>
  );
}
