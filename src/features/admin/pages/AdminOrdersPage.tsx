import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { ChevronRight, Search, X } from "lucide-react";
import { regionLabel } from "@/config/checkout";
import type { PaymentMethod } from "@/types";
import { cn } from "@/lib/cn";
import { Card, FilterSelect, Ltr, Money, PaymentBadge, StatusPill } from "../components/ui";
import { useAdminT } from "../i18n";
import { customerName, formatShortDate, matchesCurrency, nextStatus } from "../lib";
import { useAdminOrders, useAdminUi, useOrderOverrides } from "../store";
import { ORDER_STATUSES, type AdminOrder, type OrderStatus } from "../types";

type StatusTab = "all" | OrderStatus;
type RegionFilter = "all" | "EG" | "US";

function QuickAction({ order }: { order: AdminOrder }) {
  const { t, fmt } = useAdminT();
  const setStatus = useOrderOverrides((s) => s.setStatus);
  const next = nextStatus(order.status);
  if (!next)
    return (
      <span className="inline-flex h-8 items-center gap-0.5 text-[12.5px] font-medium text-taupe-500">
        {t.orders.view}
        <ChevronRight className="size-3.5 rtl:-scale-x-100" />
      </span>
    );
  return (
    <button
      type="button"
      onClick={(e) => {
        // The row opens the drawer; advancing must not.
        e.stopPropagation();
        setStatus(order, next);
      }}
      onKeyDown={(e) => e.stopPropagation()}
      className="inline-flex h-8 items-center whitespace-nowrap rounded-full border border-cream-200 bg-white px-3 text-[12.5px] font-medium text-cocoa-900 transition-colors hover:border-cocoa-900 hover:bg-cocoa-900 hover:text-white"
    >
      {fmt(t.orders.advance, { status: t.status[next] })}
    </button>
  );
}

export default function AdminOrdersPage() {
  const { t, lang, fmt } = useAdminT();
  const orders = useAdminOrders();
  const { currency, showOrder } = useAdminUi();
  const [params, setParams] = useSearchParams();
  const tab = (params.get("status") as StatusTab) || "all";
  const [query, setQuery] = useState("");
  const [payment, setPayment] = useState<"all" | PaymentMethod>("all");
  const [region, setRegion] = useState<RegionFilter>("all");

  const setTab = (next: StatusTab) =>
    setParams(
      (p) => {
        if (next === "all") p.delete("status");
        else p.set("status", next);
        return p;
      },
      { replace: true },
    );

  // Everything except the status tab, so tab counts reflect the other filters.
  const base = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter(
      (o) =>
        matchesCurrency(o, currency) &&
        (payment === "all" || o.payment.method === payment) &&
        (region === "all" || o.address.country === region) &&
        (!q ||
          o.number.toLowerCase().includes(q) ||
          customerName(o).toLowerCase().includes(q) ||
          o.contact.email.toLowerCase().includes(q)),
    );
  }, [orders, currency, payment, region, query]);

  const counts = useMemo(() => {
    const c: Record<StatusTab, number> = { all: base.length } as Record<StatusTab, number>;
    for (const s of ORDER_STATUSES) c[s] = 0;
    for (const o of base) c[o.status]++;
    return c;
  }, [base]);

  const rows = tab === "all" ? base : base.filter((o) => o.status === tab);
  const filtered = query || payment !== "all" || region !== "all";
  const clear = () => {
    setQuery("");
    setPayment("all");
    setRegion("all");
  };

  const regionCell = (o: AdminOrder) => (
    <span className="flex items-center gap-2">
      <span
        className="rounded-md bg-cream-100 px-1.5 py-0.5 text-[10.5px] font-semibold tracking-wide text-cocoa-700"
        dir="ltr"
      >
        {o.address.country}
      </span>
      <span className="truncate text-taupe-600">{regionLabel(o.address.region, lang)}</span>
    </span>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[32px] font-medium leading-tight tracking-[-0.04em] text-cocoa-900">
          {t.orders.title}
        </h1>
        <p className="mt-1 text-[14px] text-taupe-600">{t.orders.lead}</p>
      </div>

      <Card className="overflow-hidden">
        {/* Status tabs */}
        <div className="overflow-x-auto border-b border-cream-200 [scrollbar-width:none]">
          <div role="tablist" className="flex min-w-max gap-1 px-3 pt-2 sm:px-4">
            {(["all", ...ORDER_STATUSES] as StatusTab[]).map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={tab === s}
                onClick={() => setTab(s)}
                className={cn(
                  "relative flex h-11 items-center gap-2 px-3 text-[13.5px] font-medium transition-colors",
                  tab === s ? "text-cocoa-900" : "text-taupe-600 hover:text-cocoa-900",
                )}
              >
                {t.status[s]}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-px text-[11px] font-semibold tabular-nums",
                    tab === s
                      ? "bg-cocoa-900 text-white"
                      : s === "pending" && counts[s] > 0
                        ? "bg-honey/15 text-[#9a6614]"
                        : "bg-cream-100 text-taupe-600",
                  )}
                >
                  {counts[s]}
                </span>
                {tab === s && (
                  <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-cocoa-900" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5 px-4 py-4 sm:px-5">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-taupe-500"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.orders.search}
              aria-label={t.orders.search}
              className="h-10 w-full rounded-full border border-cream-200 bg-cream-50 ps-10 pe-4 text-[13.5px] text-cocoa-900 outline-none transition-colors placeholder:text-taupe-500 focus:border-sand-400 focus:bg-white"
            />
          </div>
          <FilterSelect
            label={t.orders.payment}
            value={payment}
            onChange={setPayment}
            options={[
              { value: "all", label: t.orders.allPayments },
              { value: "cod", label: t.paymentMethod.cod },
              { value: "card", label: t.paymentMethod.card },
              { value: "valu", label: "valU" },
              { value: "contact", label: "Contact" },
            ]}
          />
          <FilterSelect
            label={t.orders.region}
            value={region}
            onChange={setRegion}
            options={[
              { value: "all", label: t.orders.allRegions },
              { value: "EG", label: t.orders.egypt },
              { value: "US", label: t.orders.us },
            ]}
          />
          {filtered && (
            <button
              type="button"
              onClick={clear}
              className="flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-taupe-600 hover:bg-cream-100 hover:text-cocoa-900"
            >
              <X className="size-3.5" />
              {t.orders.clear}
            </button>
          )}
          <span className="ms-auto text-[12.5px] tabular-nums text-taupe-500">
            {fmt(t.orders.showing, { n: rows.length })}
          </span>
        </div>

        {rows.length === 0 ? (
          <div className="border-t border-cream-200 px-6 py-16 text-center">
            <p className="text-[14px] text-taupe-600">{t.orders.empty}</p>
            {filtered && (
              <button
                type="button"
                onClick={clear}
                className="mt-3 text-[13px] font-medium text-cocoa-900 underline underline-offset-4"
              >
                {t.orders.clear}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[920px] text-[13.5px]">
                <thead>
                  <tr className="border-y border-cream-200 bg-cream-50/70 text-start text-[11.5px] font-semibold uppercase tracking-[0.08em] text-taupe-500">
                    {[
                      t.orders.colOrder,
                      t.orders.colDate,
                      t.orders.colCustomer,
                      t.orders.colRegion,
                      t.orders.colPayment,
                    ].map((h) => (
                      <th key={h} className="px-4 py-3 text-start font-semibold first:ps-5">
                        {h}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-end font-semibold">{t.orders.colTotal}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t.orders.colStatus}</th>
                    <th className="px-4 py-3 pe-5 text-end font-semibold">{t.orders.colAction}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {rows.map((o) => (
                    <tr
                      key={o.number}
                      onClick={() => showOrder(o.number)}
                      onKeyDown={(e) => e.key === "Enter" && showOrder(o.number)}
                      tabIndex={0}
                      className="cursor-pointer outline-none transition-colors hover:bg-cream-50 focus-visible:bg-cream-100"
                    >
                      <td className="px-4 py-3.5 ps-5 font-medium text-cocoa-900">
                        <span className="flex items-center gap-2">
                          <Ltr>{o.number}</Ltr>
                          {o.source === "storefront" && (
                            <span
                              className="size-1.5 rounded-full bg-sage"
                              title={lang === "ar" ? "طلب من المتجر" : "Storefront order"}
                            />
                          )}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 tabular-nums text-taupe-600">
                        {formatShortDate(o.createdAt, lang)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="block font-medium text-cocoa-900">{customerName(o)}</span>
                        <span
                          className="block max-w-[200px] truncate text-[12px] text-taupe-500"
                          dir="ltr"
                        >
                          {o.contact.email}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">{regionCell(o)}</td>
                      <td className="px-4 py-3.5">
                        <PaymentBadge order={o} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-end font-semibold text-cocoa-900">
                        <Money amount={o.totals.total} currency={o.currency} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill status={o.status} />
                      </td>
                      <td className="px-4 py-3.5 pe-5 text-end">
                        <QuickAction order={o} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-cream-200 border-t border-cream-200 md:hidden">
              {rows.map((o) => (
                <li key={o.number}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => showOrder(o.number)}
                    onKeyDown={(e) => e.key === "Enter" && showOrder(o.number)}
                    className="block w-full px-4 py-4 text-start hover:bg-cream-50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[14px] font-medium text-cocoa-900">
                          <Ltr>{o.number}</Ltr>
                        </p>
                        <p className="truncate text-[12.5px] text-taupe-500">
                          {customerName(o)} · {formatShortDate(o.createdAt, lang)}
                        </p>
                      </div>
                      <p className="text-[14px] font-semibold text-cocoa-900">
                        <Money amount={o.totals.total} currency={o.currency} />
                      </p>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]">
                      <StatusPill status={o.status} />
                      <PaymentBadge order={o} />
                      {regionCell(o)}
                    </div>
                    <div className="mt-3">
                      <QuickAction order={o} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </div>
  );
}
