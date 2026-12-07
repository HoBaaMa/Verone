import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Mail, MapPin, Phone, StickyNote, X } from "lucide-react";
import { regionLabel } from "@/config/checkout";
import { drawerOverlayTransition, drawerPanelTransition } from "@/lib/drawerMotion";
import { useDrawerBehavior } from "@/lib/useDrawerBehavior";
import { cn } from "@/lib/cn";
import { useAdminT } from "../i18n";
import type { PaymentStatus } from "@/types";
import { customerName, formatDateTime, itemTitle } from "../lib";
import { useAdminOrders, useAdminUi, useOrderOverrides } from "../store";
import { ORDER_STATUSES, type AdminOrder, type OrderStatus } from "../types";
import {
  Ltr,
  Money,
  PAYMENT_TONE,
  PaymentBadge,
  PaymentStatusText,
  Segmented,
  StatusPill,
  statusDot,
} from "./ui";

const PAYMENT_STATUSES: PaymentStatus[] = ["unpaid", "paid", "refunded"];
const PAYMENT_DOT: Record<PaymentStatus, string> = {
  paid: "bg-sage",
  unpaid: "bg-honey",
  refunded: "bg-sale",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-cream-200 px-6 py-5">
      <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe-500">
        {title}
      </h3>
      {children}
    </section>
  );
}

function OrderBody({ order }: { order: AdminOrder }) {
  const { t, lang, fmt } = useAdminT();
  const setStatus = useOrderOverrides((s) => s.setStatus);
  const setPaymentStatus = useOrderOverrides((s) => s.setPaymentStatus);
  const money = (n: number, negative?: boolean) => (
    <Money amount={n} currency={order.currency} negative={negative} />
  );
  const a = order.address;
  const isEg = a.country === "EG";

  return (
    <>
      <Section title={t.drawer.updateStatus}>
        <div className="relative">
          <span
            className={cn(
              "pointer-events-none absolute start-4 top-1/2 size-2 -translate-y-1/2 rounded-full",
              statusDot(order.status),
            )}
          />
          <select
            value={order.status}
            onChange={(e) => setStatus(order, e.target.value as OrderStatus)}
            className="h-11 w-full appearance-none rounded-full border border-cream-200 bg-cream-50 ps-9 pe-10 text-[14px] font-medium text-cocoa-900 outline-none transition-colors hover:border-sand-300 focus:border-sand-400"
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t.status[s]}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-taupe-500" />
        </div>

        <ol className="mt-5 space-y-0">
          {[...order.timeline].reverse().map((e, i, list) => (
            <li
              key={`${e.payment ?? e.status}-${e.at}-${list.length - i}`}
              className="relative flex gap-3 pb-4 last:pb-0"
            >
              {i < list.length - 1 && (
                <span
                  className="absolute start-[5px] top-4 h-[calc(100%-8px)] w-px bg-cream-200"
                  aria-hidden
                />
              )}
              <span
                className={cn(
                  "relative mt-1.5 size-[11px] shrink-0 rounded-full ring-4 ring-white",
                  e.payment
                    ? cn(PAYMENT_DOT[e.payment], i > 0 && "opacity-50")
                    : i === 0
                      ? statusDot(e.status)
                      : "bg-sand-300",
                )}
              />
              <div className="flex flex-1 items-baseline justify-between gap-3">
                <span
                  className={cn(
                    "text-[13.5px]",
                    i === 0 ? "font-semibold text-cocoa-900" : "text-taupe-600",
                  )}
                >
                  {e.payment ? (
                    <>
                      {t.drawer.paymentEvent} ·{" "}
                      <span className={cn("font-medium", PAYMENT_TONE[e.payment])}>
                        {t.paymentStatus[e.payment]}
                      </span>
                    </>
                  ) : (
                    t.status[e.status]
                  )}
                </span>
                <span className="text-[12px] tabular-nums text-taupe-500">
                  {formatDateTime(e.at, lang)}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section title={`${t.drawer.items} · ${order.items.reduce((n, i) => n + i.quantity, 0)}`}>
        <ul className="space-y-3">
          {order.items.map((item) => {
            const title = itemTitle(item, lang);
            const unit = item.prices[order.currency]?.price ?? item.prices.USD.price;
            return (
              <li key={item.productId} className="flex gap-3">
                <img
                  src={item.image}
                  alt=""
                  className="size-14 shrink-0 rounded-xl border border-cream-200 bg-cream-50 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p
                    className="text-[11px] font-semibold uppercase tracking-[0.08em] text-taupe-500"
                    dir="ltr"
                  >
                    {item.brand}
                  </p>
                  <p className="truncate text-[13.5px] font-medium text-cocoa-900">{title.name}</p>
                  <p className="text-[12px] text-taupe-500">
                    {title.size} · {fmt(t.drawer.qty, { n: item.quantity })}
                  </p>
                </div>
                <p className="text-[13.5px] font-medium tabular-nums text-cocoa-900">
                  {money(unit * item.quantity)}
                </p>
              </li>
            );
          })}
        </ul>
        <dl className="mt-5 space-y-2 rounded-2xl bg-cream-50 p-4 text-[13px]">
          <div className="flex justify-between">
            <dt className="text-taupe-600">{t.drawer.subtotal}</dt>
            <dd className="tabular-nums text-cocoa-900">{money(order.totals.subtotal)}</dd>
          </div>
          {order.totals.savings > 0 && (
            <div className="flex justify-between">
              <dt className="text-taupe-600">{t.drawer.savings}</dt>
              <dd className="text-sale">{money(order.totals.savings, true)}</dd>
            </div>
          )}
          {order.totals.discount > 0 && (
            <div className="flex justify-between">
              <dt className="text-taupe-600">
                {t.drawer.promo} · <bdi dir="ltr">{order.totals.couponCode}</bdi>
              </dt>
              <dd className="text-sale">{money(order.totals.discount, true)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-taupe-600">
              {t.drawer.delivery} ·{" "}
              {order.delivery === "express" ? t.drawer.express : t.drawer.standard}
            </dt>
            <dd className="tabular-nums text-cocoa-900">
              {order.totals.deliveryFee === 0 ? t.drawer.free : money(order.totals.deliveryFee)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-cream-200 pt-2.5 text-[15px] font-semibold">
            <dt className="text-cocoa-900">{t.drawer.total}</dt>
            <dd className="tabular-nums text-cocoa-900">{money(order.totals.total)}</dd>
          </div>
        </dl>
      </Section>

      <Section title={t.drawer.paymentTitle}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PaymentBadge order={order} />
            {order.payment.cardLast4 && (
              <span className="text-[12.5px] tabular-nums text-taupe-600" dir="ltr">
                •••• {order.payment.cardLast4}
              </span>
            )}
          </div>
          <PaymentStatusText order={order} />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream-50 p-3 ps-4">
          <span className="text-[12.5px] font-medium text-taupe-600">{t.drawer.paymentStatus}</span>
          <Segmented<PaymentStatus>
            size="sm"
            label={t.drawer.paymentStatus}
            value={order.paymentStatus}
            onChange={(v) => setPaymentStatus(order, v)}
            options={PAYMENT_STATUSES.map((s) => ({ value: s, label: t.paymentStatus[s] }))}
          />
        </div>
        {order.payment.method === "cod" && order.paymentStatus === "unpaid" && (
          <p className="mt-2.5 text-[12px] leading-relaxed text-taupe-500">{t.drawer.codHint}</p>
        )}
      </Section>

      <Section title={t.drawer.customer}>
        <p className="text-[14px] font-medium text-cocoa-900">{customerName(order)}</p>
        <div className="mt-2 space-y-1.5 text-[13px] text-taupe-600">
          <p className="flex items-center gap-2">
            <Mail className="size-3.5 shrink-0" strokeWidth={1.75} />
            <a
              href={`mailto:${order.contact.email}`}
              className="truncate hover:text-cocoa-900"
              dir="ltr"
            >
              {order.contact.email}
            </a>
          </p>
          <p className="flex items-center gap-2">
            <Phone className="size-3.5 shrink-0" strokeWidth={1.75} />
            <span dir="ltr" className="tabular-nums">
              {order.contact.phone}
            </span>
          </p>
        </div>
      </Section>

      <Section title={t.drawer.shipping}>
        <div className="flex gap-2.5">
          <MapPin className="mt-0.5 size-4 shrink-0 text-taupe-500" strokeWidth={1.75} />
          <dl className="grid flex-1 grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
            <dt className="text-taupe-500">{isEg ? t.drawer.governorate : t.drawer.state}</dt>
            <dd className="text-cocoa-900">
              {regionLabel(a.region, lang)} ·{" "}
              {isEg
                ? lang === "ar"
                  ? "مصر"
                  : "Egypt"
                : lang === "ar"
                  ? "الولايات المتحدة"
                  : "United States"}
            </dd>
            <dt className="text-taupe-500">{lang === "ar" ? "العنوان" : "Address"}</dt>
            <dd className="text-cocoa-900">
              {a.street}, {a.city}
            </dd>
            {a.details && (
              <>
                <dt className="text-taupe-500">
                  {isEg ? t.drawer.building : lang === "ar" ? "شقة / جناح" : "Apt / suite"}
                </dt>
                <dd className="text-cocoa-900">{a.details}</dd>
              </>
            )}
            {isEg && a.landmark && (
              <>
                <dt className="text-taupe-500">{t.drawer.landmark}</dt>
                <dd className="text-cocoa-900">{a.landmark}</dd>
              </>
            )}
            {!isEg && a.postalCode && (
              <>
                <dt className="text-taupe-500">{t.drawer.zip}</dt>
                <dd className="tabular-nums text-cocoa-900">{a.postalCode}</dd>
              </>
            )}
          </dl>
        </div>
      </Section>

      {order.note && (
        <Section title={t.drawer.note}>
          <p className="flex gap-2.5 rounded-2xl border border-honey/20 bg-honey/[0.07] p-3.5 text-[13.5px] leading-relaxed text-cocoa-900">
            <StickyNote className="mt-0.5 size-4 shrink-0 text-[#9a6614]" strokeWidth={1.75} />
            {order.note}
          </p>
        </Section>
      )}
    </>
  );
}

export function OrderDrawer() {
  const { t, lang, fmt } = useAdminT();
  const orders = useAdminOrders();
  const { openOrder, showOrder } = useAdminUi();
  const current = orders.find((o) => o.number === openOrder) ?? null;
  // Keep the last order rendered while the panel slides closed.
  const [shown, setShown] = useState<AdminOrder | null>(current);
  useEffect(() => {
    if (current) setShown(current);
  }, [current]);
  const open = current !== null;
  const close = useCallback(() => showOrder(null), [showOrder]);
  const closeRef = useRef<HTMLButtonElement>(null);
  useDrawerBehavior(open, close, closeRef);

  return (
    <div className={cn("fixed inset-0 z-[90]", !open && "pointer-events-none")} aria-hidden={!open}>
      <div
        onClick={close}
        className={cn(
          "absolute inset-0 bg-cocoa-900/30 backdrop-blur-[2px]",
          drawerOverlayTransition,
          open ? "opacity-100" : "opacity-0",
        )}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={shown?.number}
        inert={!open}
        // Marks the topmost drawer so a slide-over underneath ignores Escape.
        data-top={open || undefined}
        className={cn(
          "absolute inset-y-0 end-0 flex w-full flex-col bg-white shadow-[-24px_0_48px_-24px_rgb(44_26_25/0.3)] sm:w-[520px] sm:rounded-s-3xl",
          drawerPanelTransition,
          open ? "visible translate-x-0" : "invisible translate-x-full rtl:-translate-x-full",
        )}
      >
        {shown && (
          <>
            <header className="flex items-start justify-between gap-4 px-6 pb-5 pt-6">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-cocoa-900">
                    <Ltr>{shown.number}</Ltr>
                  </h2>
                  <StatusPill status={shown.status} />
                </div>
                <p className="mt-1 text-[13px] text-taupe-600">
                  {fmt(t.drawer.placed, { date: formatDateTime(shown.createdAt, lang) })}
                  {shown.source === "storefront" && (
                    <span className="ms-2 rounded-full bg-cream-100 px-2 py-0.5 text-[11.5px] font-medium text-cocoa-700">
                      {t.drawer.storefront}
                    </span>
                  )}
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                aria-label={t.drawer.close}
                className="flex size-10 shrink-0 items-center justify-center rounded-full border border-cream-200 text-cocoa-900 transition-colors hover:bg-cream-100"
              >
                <X className="size-4" />
              </button>
            </header>
            <div className="flex-1 overflow-y-auto overscroll-contain pb-6">
              <OrderBody order={shown} />
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
