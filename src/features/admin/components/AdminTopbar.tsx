import { useEffect, useMemo, useRef, useState } from "react";
import { Link as RouterLink, useLocation } from "react-router";
import {
  Bell,
  ChevronDown,
  Languages,
  LogOut,
  Menu,
  PackageSearch,
  Search,
  ShoppingBag,
  RotateCcw,
} from "lucide-react";
import { localizePath } from "@/i18n/config";
import { toProduct, useCatalogRecords } from "@/store/catalogStore";
import { useInventoryStore } from "@/store/inventoryStore";
import { isLowStock } from "../config";
import { cn } from "@/lib/cn";
import { useAdminT } from "../i18n";
import { customerName, formatShortDate } from "../lib";
import { useAdminOrders, useAdminSession, useAdminUi } from "../store";
import type { CurrencyFilter } from "../types";
import { Avatar, Ltr, Money, popoverPanel, Segmented, usePopover } from "./ui";
import { ConfirmDialog } from "./ConfirmDialog";
import { demoDataService } from "@/services";
import { toast } from "../toast";

function CommandSearch() {
  const { t, lang, fmt } = useAdminT();
  const orders = useAdminOrders();
  const showOrder = useAdminUi((s) => s.showOrder);
  const stock = useInventoryStore((s) => s.stock);
  const [query, setQuery] = useState("");
  const [open, setOpen, ref] = usePopover<HTMLDivElement>();
  const inputRef = useRef<HTMLInputElement>(null);
  const q = query.trim().toLowerCase();

  // ⌘K / Ctrl+K focuses the search from anywhere in the dashboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const records = useCatalogRecords();
  const results = useMemo(() => {
    if (!q) return { orders: [], products: [] };
    const orderHits = orders
      .filter(
        (o) =>
          o.number.toLowerCase().includes(q) ||
          customerName(o).toLowerCase().includes(q) ||
          o.contact.email.toLowerCase().includes(q),
      )
      .slice(0, 5);
    const productHits = records
      .map((r) => toProduct(r, lang))
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.slug.includes(q),
      )
      .slice(0, 5);
    return { orders: orderHits, products: productHits };
  }, [q, orders, lang, records]);

  const empty = q && !results.orders.length && !results.products.length;

  return (
    <div ref={ref} className="relative w-full max-w-[440px]">
      <Search
        className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-taupe-500"
        strokeWidth={1.75}
      />
      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder={t.top.searchPlaceholder}
        aria-label={t.top.searchPlaceholder}
        className="h-10 w-full rounded-full border border-cream-200 bg-white ps-10 pe-12 text-[13.5px] text-cocoa-900 outline-none transition-[border-color,box-shadow] placeholder:text-taupe-500 focus:border-sand-400 focus:shadow-[0_0_0_4px_rgb(243_233_223/0.7)]"
      />
      <kbd className="pointer-events-none absolute end-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-cream-200 bg-cream-50 px-1.5 py-0.5 font-sans text-[10.5px] font-medium text-taupe-500 sm:block">
        ⌘K
      </kbd>
      {open && q && (
        <div className={cn(popoverPanel, "inset-x-0 max-h-[70vh] overflow-y-auto p-2")}>
          {empty && (
            <p className="px-3 py-6 text-center text-[13px] text-taupe-600">
              {fmt(t.top.searchEmpty, { q: query })}
            </p>
          )}
          {results.orders.length > 0 && (
            <div>
              <p className="px-3 pb-1 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-taupe-500">
                {t.top.searchOrders}
              </p>
              {results.orders.map((o) => (
                <button
                  key={o.number}
                  type="button"
                  onClick={() => {
                    showOrder(o.number);
                    setOpen(false);
                    setQuery("");
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start hover:bg-cream-50"
                >
                  <ShoppingBag className="size-4 shrink-0 text-taupe-500" strokeWidth={1.75} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium text-cocoa-900">
                      <Ltr>{o.number}</Ltr>
                    </span>
                    <span className="block truncate text-[12px] text-taupe-600">
                      {customerName(o)} · {formatShortDate(o.createdAt, lang)}
                    </span>
                  </span>
                  <span className="text-[12.5px] font-medium text-cocoa-900">
                    <Money amount={o.totals.total} currency={o.currency} />
                  </span>
                </button>
              ))}
            </div>
          )}
          {results.products.length > 0 && (
            <div className="mt-1">
              <p className="px-3 pb-1 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-taupe-500">
                {t.top.searchProducts}
              </p>
              {results.products.map((p) => (
                <a
                  key={p.id}
                  href={`${import.meta.env.BASE_URL.replace(/\/$/, "")}${localizePath(`/product/${p.slug}`, lang)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-cream-50"
                >
                  <img
                    src={p.images[0]?.url}
                    alt=""
                    className="size-9 shrink-0 rounded-lg bg-cream-100 object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-cocoa-900">
                      {p.name}
                    </span>
                    <span className="block text-[12px] text-taupe-600">
                      <span dir="ltr">
                        {p.brand} · {p.id.toUpperCase()}
                      </span>
                    </span>
                  </span>
                  <span
                    className={cn(
                      "text-[12px] font-medium tabular-nums",
                      isLowStock(stock[p.id] ?? 0)
                        ? "text-[#9a6614]"
                        : "text-taupe-600",
                    )}
                  >
                    {stock[p.id] ?? 0}
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Notifications() {
  const { t, lang, fmt } = useAdminT();
  const orders = useAdminOrders();
  const stock = useInventoryStore((s) => s.stock);
  const showOrder = useAdminUi((s) => s.showOrder);
  const [open, setOpen, ref] = usePopover<HTMLDivElement>();
  const pending = orders.filter((o) => o.status === "pending").slice(0, 4);
  const records = useCatalogRecords();
  const allLow = records.filter((p) => isLowStock(stock[p.id] ?? 0));
  const low = allLow.slice(0, 3).map((r) => toProduct(r, lang));
  const count = pending.length + low.length;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={t.top.notifications}
        aria-expanded={open}
        className="relative flex size-10 items-center justify-center rounded-full text-cocoa-900 transition-colors hover:bg-cream-100"
      >
        <Bell className="size-[18px]" strokeWidth={1.75} />
        {count > 0 && (
          <span className="absolute end-2.5 top-2.5 size-2 rounded-full bg-sale ring-2 ring-cream-50" />
        )}
      </button>
      {open && (
        <div className={cn(popoverPanel, "end-0 w-[340px] max-w-[calc(100vw-24px)]")}>
          <p className="px-3 pb-2 pt-2 text-[13px] font-semibold text-cocoa-900">
            {t.top.notifications}
          </p>
          {count === 0 && (
            <p className="px-3 pb-4 text-[13px] text-taupe-600">{t.top.noNotifications}</p>
          )}
          {pending.map((o) => (
            <button
              key={o.number}
              type="button"
              onClick={() => {
                showOrder(o.number);
                setOpen(false);
              }}
              className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-start hover:bg-cream-50"
            >
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-honey/15 text-[#9a6614]">
                <ShoppingBag className="size-3.5" strokeWidth={2} />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] text-cocoa-900">
                  {/* LRI…PDI isolates the order number inside translated copy. */}
                  {fmt(t.top.newOrder, { number: `\u2066${o.number}\u2069` })}
                </span>
                <span className="block text-[12px] text-taupe-500">
                  {customerName(o)} · <Money amount={o.totals.total} currency={o.currency} />
                </span>
              </span>
            </button>
          ))}
          {low.map((p) => (
            <div key={p.id} className="flex items-start gap-3 rounded-xl px-3 py-2.5">
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-sale/10 text-[#b8343a]">
                <PackageSearch className="size-3.5" strokeWidth={2} />
              </span>
              <span className="block text-[13px] text-cocoa-900">
                {fmt(t.top.lowStock, { name: p.name, qty: stock[p.id] ?? 0 })}
              </span>
            </div>
          ))}
          {allLow.length > 0 && (
            <RouterLink
              to={localizePath("/admin/products?stock=low", lang)}
              onClick={() => setOpen(false)}
              className="mt-1 flex items-center justify-center rounded-xl border-t border-cream-200 px-3 py-2.5 text-[12.5px] font-medium text-cocoa-900 hover:bg-cream-50"
            >
              {fmt(t.top.viewLowStock, { n: allLow.length })}
            </RouterLink>
          )}
        </div>
      )}
    </div>
  );
}

function ProfileMenu() {
  const { t } = useAdminT();
  const { admin, signOut } = useAdminSession();
  const [open, setOpen, ref] = usePopover<HTMLDivElement>();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  if (!admin) return null;
  const resetAll = async () => {
    setResetting(true);
    try {
      await demoDataService.resetAllDemoData();
      toast(t.demo.resetDone);
      setConfirmReset(false);
    } catch {
      toast(t.toast.error, "error");
    } finally {
      setResetting(false);
    }
  };
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full p-1 pe-2 transition-colors hover:bg-cream-100"
      >
        <Avatar name={admin.name} className="bg-cocoa-900 text-white" />
        <span className="hidden text-start xl:block">
          <span className="block text-[13px] font-medium leading-tight text-cocoa-900">
            {admin.name}
          </span>
          <span className="block text-[11.5px] leading-tight text-taupe-500">{t.top.role}</span>
        </span>
        <ChevronDown className="hidden size-3.5 text-taupe-500 sm:block" />
      </button>
      {open && (
        <div className={cn(popoverPanel, "end-0 w-60")}>
          <div className="px-3 pb-2.5 pt-2">
            <p className="text-[13px] font-medium text-cocoa-900">{admin.name}</p>
            <p className="text-[12px] text-taupe-500">{admin.email}</p>
          </div>
          <div className="h-px bg-cream-200" />
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setConfirmReset(true);
            }}
            className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-cocoa-900 hover:bg-cream-50"
          >
            <RotateCcw className="size-4 text-taupe-500" strokeWidth={1.75} />
            {t.demo.resetAll}
          </button>
          <button
            type="button"
            onClick={signOut}
            className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-cocoa-900 hover:bg-cream-50"
          >
            <LogOut className="size-4 text-taupe-500 rtl:-scale-x-100" strokeWidth={1.75} />
            {t.top.signOut}
          </button>
        </div>
      )}
      <ConfirmDialog
        open={confirmReset}
        tone="neutral"
        title={t.demo.resetTitle}
        body={t.demo.resetBody}
        confirmLabel={t.demo.resetConfirm}
        busy={resetting}
        onConfirm={() => void resetAll()}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}

export function AdminTopbar() {
  const { t, lang } = useAdminT();
  const { pathname, search } = useLocation();
  const { currency, setCurrency, setMobileNav } = useAdminUi();
  const target = lang === "ar" ? "en" : "ar";

  return (
    <header className="sticky top-0 z-30 border-b border-cream-200/80 bg-cream-50/85 backdrop-blur-md">
      <div className="flex h-16 items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setMobileNav(true)}
          aria-label={t.nav.openMenu}
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-cocoa-900 hover:bg-cream-100 lg:hidden"
        >
          <Menu className="size-5" strokeWidth={1.75} />
        </button>
        <div className="min-w-0 flex-1">
          <CommandSearch />
        </div>
        <div className="hidden md:block">
          <Segmented<CurrencyFilter>
            label={t.top.currency}
            value={currency}
            onChange={setCurrency}
            size="sm"
            options={[
              { value: "ALL", label: t.top.all },
              { value: "EGP", label: "EGP" },
              { value: "USD", label: "USD" },
            ]}
          />
        </div>
        <RouterLink
          to={`${localizePath(pathname, target)}${search}`}
          lang={target}
          hrefLang={target}
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-cocoa-900 transition-colors hover:bg-cream-100"
        >
          <Languages className="size-4" strokeWidth={1.75} />
          <span className="hidden sm:inline">{lang === "ar" ? "EN" : "العربية"}</span>
        </RouterLink>
        <Notifications />
        <ProfileMenu />
      </div>
      {/* Currency filter moves below the bar on small screens. */}
      <div className="flex justify-end px-4 pb-3 md:hidden">
        <Segmented<CurrencyFilter>
          label={t.top.currency}
          value={currency}
          onChange={setCurrency}
          size="sm"
          options={[
            { value: "ALL", label: t.top.all },
            { value: "EGP", label: "EGP" },
            { value: "USD", label: "USD" },
          ]}
        />
      </div>
    </header>
  );
}
