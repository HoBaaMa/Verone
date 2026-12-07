import type { CartItem, CurrencyCode } from "@/types";
import { LOCALES } from "@/config/locale";
import { formatMoney } from "@/lib/money";
import { dateLocale } from "@/lib/format";
import type { Lang } from "@/i18n/config";
import type { AdminOrder, CurrencyFilter, OrderStatus } from "./types";

const localeFor = (currency: CurrencyCode) => LOCALES.find((l) => l.currency === currency)!;

export const EGP_PER_USD = localeFor("EGP").rate;

export const formatAmount = (amount: number, currency: CurrencyCode, lang: Lang) =>
  formatMoney(amount, localeFor(currency), lang);

/**
 * Prefixed amounts ("$1,240", "E£980") must stay LTR so the symbol and any
 * minus sign never flip in RTL. Arabic EGP ("980 ج.م") keeps its natural order.
 */
export const amountDir = (currency: CurrencyCode, lang: Lang) =>
  lang === "ar" && currency === "EGP" ? undefined : ("ltr" as const);

/** Short figure for chart axes and dense KPIs: "$12.4k", "E£1.2M". */
export function formatCompact(amount: number, currency: CurrencyCode, lang: Lang) {
  const value = new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: amount >= 1000 ? 1 : 0,
  }).format(amount);
  if (currency === "EGP") return lang === "ar" ? `${value}\u00a0ج.م` : `E£${value}`;
  return `$${value}`;
}

/** Order total in USD, for combined "All currencies" figures. */
export const totalInUsd = (o: AdminOrder) =>
  o.currency === "USD" ? o.totals.total : o.totals.total / EGP_PER_USD;

/** Total for the active currency filter; `ALL` reports in USD. */
export const reportingCurrency = (filter: CurrencyFilter): CurrencyCode =>
  filter === "EGP" ? "EGP" : "USD";

export const matchesCurrency = (o: AdminOrder, filter: CurrencyFilter) =>
  filter === "ALL" || o.currency === filter;

export const valueIn = (o: AdminOrder, filter: CurrencyFilter) =>
  filter === "ALL" ? totalInUsd(o) : o.totals.total;

export const customerName = (o: AdminOrder) =>
  `${o.contact.firstName} ${o.contact.lastName}`.trim();

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

export const itemTitle = (item: CartItem, lang: Lang) => item.titles?.[lang] ?? item;

export const ACTIVE_STATUSES: OrderStatus[] = ["pending", "confirmed", "processing", "shipped"];

const FLOW: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered"];

/** The next fulfilment step, or null when the order is closed. */
export const nextStatus = (s: OrderStatus): OrderStatus | null => {
  const i = FLOW.indexOf(s);
  return i >= 0 && i < FLOW.length - 1 ? FLOW[i + 1] : null;
};

export const formatShortDate = (iso: string, lang: Lang) =>
  new Date(iso).toLocaleDateString(dateLocale(lang), { month: "short", day: "numeric" });

export const formatDateTime = (iso: string, lang: Lang) =>
  new Date(iso).toLocaleString(dateLocale(lang), {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

export const DAY_MS = 86_400_000;
