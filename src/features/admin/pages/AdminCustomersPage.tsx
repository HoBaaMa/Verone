import { useMemo, useState } from "react";
import { ChevronRight, Mail, MapPin, Phone, Search, X } from "lucide-react";
import { regionLabel } from "@/config/checkout";
import { listDemoAccounts } from "@/services/mock/mockAuthService";
import { cn } from "@/lib/cn";
import { Avatar, Card, FilterSelect, Ltr, Money, StatusPill } from "../components/ui";
import { SlideOver } from "../components/SlideOver";
import { useAdminT } from "../i18n";
import { formatShortDate } from "../lib";
import { useAdminOrders, useAdminUi } from "../store";
import { buildCustomers, type Customer } from "../customers";

type Region = "all" | "EG" | "US";

function Spend({ customer }: { customer: Customer }) {
  const parts = (["EGP", "USD"] as const).filter((c) => customer.spend[c] > 0);
  if (!parts.length) return <span className="text-taupe-500">—</span>;
  return (
    <span className="flex flex-col items-end gap-0.5">
      {parts.map((c) => (
        <Money key={c} amount={Math.round(customer.spend[c])} currency={c} className="font-semibold text-cocoa-900" />
      ))}
    </span>
  );
}

export default function AdminCustomersPage() {
  const { t, lang, fmt } = useAdminT();
  const c = t.customers;
  const orders = useAdminOrders();
  const customers = useMemo(() => buildCustomers(orders, listDemoAccounts()), [orders]);
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<Region>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const open = customers.find((x) => x.id === openId) ?? null;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    return customers.filter(
      (x) =>
        (region === "all" || x.region === region) &&
        (!q ||
          x.name.toLowerCase().includes(q) ||
          x.email.toLowerCase().includes(q) ||
          (digits.length >= 3 && x.phone.replace(/\D/g, "").includes(digits))),
    );
  }, [customers, query, region]);

  const regionChip = (x: Customer) =>
    x.region ? (
      <span dir="ltr" className="rounded-md bg-cream-100 px-1.5 py-0.5 text-[10.5px] font-semibold tracking-wide text-cocoa-700">
        {x.region}
      </span>
    ) : (
      <span className="text-taupe-500">—</span>
    );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[32px] font-medium leading-tight tracking-[-0.04em] text-cocoa-900">{c.title}</h1>
        <p className="mt-1 text-[14px] text-taupe-600">
          {c.lead} <span className="tabular-nums">· {fmt(c.count, { n: customers.length })}</span>
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2.5 px-4 py-4 sm:px-5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-taupe-500" strokeWidth={1.75} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={c.search}
              aria-label={c.search}
              className="h-10 w-full rounded-full border border-cream-200 bg-cream-50 ps-10 pe-4 text-[13.5px] text-cocoa-900 outline-none placeholder:text-taupe-500 focus:border-sand-400 focus:bg-white"
            />
          </div>
          <FilterSelect<Region>
            label={c.region}
            value={region}
            onChange={setRegion}
            options={[
              { value: "all", label: c.allRegions },
              { value: "EG", label: c.egypt },
              { value: "US", label: c.us },
            ]}
          />
          {(query || region !== "all") && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setRegion("all");
              }}
              className="flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-taupe-600 hover:bg-cream-100 hover:text-cocoa-900"
            >
              <X className="size-3.5" />
              {t.orders.clear}
            </button>
          )}
          <span className="ms-auto text-[12.5px] tabular-nums text-taupe-500">{fmt(c.count, { n: rows.length })}</span>
        </div>

        {rows.length === 0 ? (
          <p className="border-t border-cream-200 px-6 py-16 text-center text-[14px] text-taupe-600">{c.empty}</p>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] text-[13.5px]">
                <thead>
                  <tr className="border-y border-cream-200 bg-cream-50/70 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-taupe-500">
                    <th className="px-4 py-3 ps-5 text-start font-semibold">{c.colCustomer}</th>
                    <th className="px-4 py-3 text-start font-semibold">{c.colRegion}</th>
                    <th className="px-4 py-3 text-end font-semibold">{c.colOrders}</th>
                    <th className="px-4 py-3 text-end font-semibold">{c.colSpend}</th>
                    <th className="px-4 py-3 pe-5 text-end font-semibold">{c.colLast}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {rows.map((x) => (
                    <tr
                      key={x.id}
                      tabIndex={0}
                      onClick={() => setOpenId(x.id)}
                      onKeyDown={(e) => e.key === "Enter" && setOpenId(x.id)}
                      className="cursor-pointer outline-none transition-colors hover:bg-cream-50 focus-visible:bg-cream-100"
                    >
                      <td className="px-4 py-3 ps-5">
                        <span className="flex items-center gap-3">
                          <Avatar name={x.name} />
                          <span className="min-w-0">
                            <span className="flex items-center gap-2 font-medium text-cocoa-900">
                              {x.name}
                              {x.hasAccount && (
                                <span className="rounded-full bg-cream-100 px-1.5 py-px text-[10.5px] font-medium text-cocoa-700">{c.account}</span>
                              )}
                            </span>
                            <span dir="ltr" className="block max-w-[260px] truncate text-[12px] text-taupe-500 rtl:text-end">
                              {x.email || x.phone}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-2">
                          {regionChip(x)}
                          {x.addresses[0] && <span className="text-taupe-600">{regionLabel(x.addresses[0].region, lang)}</span>}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-end font-medium tabular-nums text-cocoa-900">{x.orders.length}</td>
                      <td className="px-4 py-3 text-end"><Spend customer={x} /></td>
                      <td className="whitespace-nowrap px-4 py-3 pe-5 text-end tabular-nums text-taupe-600">
                        {x.lastOrderAt ? formatShortDate(x.lastOrderAt, lang) : c.never}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-cream-200 border-t border-cream-200 md:hidden">
              {rows.map((x) => (
                <li key={x.id}>
                  <button type="button" onClick={() => setOpenId(x.id)} className="flex w-full items-center gap-3 px-4 py-4 text-start hover:bg-cream-50">
                    <Avatar name={x.name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-cocoa-900">{x.name}</span>
                      <span className="block truncate text-[12px] text-taupe-500">
                        {x.region ?? "—"} · {fmt(t.overview.orderCount, { n: x.orders.length })}
                      </span>
                    </span>
                    <Spend customer={x} />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <SlideOver open={!!open} onClose={() => setOpenId(null)} closeLabel={c.close} title={open?.name ?? ""} subtitle={open?.email}>
        {open && <CustomerDetail customer={open} />}
      </SlideOver>
    </div>
  );
}

function CustomerDetail({ customer }: { customer: Customer }) {
  const { t, lang } = useAdminT();
  const c = t.customers;
  const showOrder = useAdminUi((s) => s.showOrder);
  return (
    <div className="grid gap-6">
      <dl className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-cream-50 p-3">
          <dt className="text-[11.5px] font-medium text-taupe-500">{c.totalOrders}</dt>
          <dd className="mt-1 text-[20px] font-semibold tabular-nums text-cocoa-900">{customer.orders.length}</dd>
        </div>
        <div className="rounded-2xl bg-cream-50 p-3">
          <dt className="text-[11.5px] font-medium text-taupe-500">{c.spend}</dt>
          <dd className="mt-1 text-[14px] [&_span]:items-start"><Spend customer={customer} /></dd>
        </div>
        <div className="rounded-2xl bg-cream-50 p-3">
          <dt className="text-[11.5px] font-medium text-taupe-500">{c.since}</dt>
          <dd className="mt-1 text-[14px] font-semibold tabular-nums text-cocoa-900">{formatShortDate(customer.firstSeenAt, lang)}</dd>
        </div>
      </dl>

      <section>
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe-500">{c.drawerContact}</h3>
        <div className="space-y-1.5 text-[13.5px] text-taupe-600">
          {customer.email && (
            <p className="flex items-center gap-2">
              <Mail className="size-3.5 shrink-0" strokeWidth={1.75} />
              <a href={`mailto:${customer.email}`} dir="ltr" className="truncate hover:text-cocoa-900">{customer.email}</a>
            </p>
          )}
          {customer.phone && (
            <p className="flex items-center gap-2">
              <Phone className="size-3.5 shrink-0" strokeWidth={1.75} />
              <span dir="ltr" className="tabular-nums">{customer.phone}</span>
            </p>
          )}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe-500">{c.drawerAddresses}</h3>
        {customer.addresses.length === 0 ? (
          <p className="text-[13px] text-taupe-500">{c.noAddresses}</p>
        ) : (
          <ul className="grid gap-2">
            {customer.addresses.map((a, i) => (
              <li key={i} className="flex gap-2.5 rounded-2xl border border-cream-200 p-3 text-[13px]">
                <MapPin className="mt-0.5 size-4 shrink-0 text-taupe-500" strokeWidth={1.75} />
                <span className="text-cocoa-900">
                  {a.street}, {a.city}
                  {a.details && <span className="block text-taupe-600">{a.details}</span>}
                  <span className="block text-taupe-500">
                    {regionLabel(a.region, lang)} · <bdi dir="ltr">{a.country}</bdi>
                    {a.postalCode && <> · <bdi dir="ltr" className="tabular-nums">{a.postalCode}</bdi></>}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-taupe-500">{c.drawerOrders}</h3>
        {customer.orders.length === 0 ? (
          <p className="text-[13px] text-taupe-500">{c.noOrders}</p>
        ) : (
          <ul className="divide-y divide-cream-200 rounded-2xl border border-cream-200">
            {customer.orders.map((o) => (
              <li key={o.number}>
                <button
                  type="button"
                  onClick={() => showOrder(o.number)}
                  className={cn("flex w-full items-center gap-3 px-3.5 py-3 text-start transition-colors hover:bg-cream-50")}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-medium text-cocoa-900"><Ltr>{o.number}</Ltr></span>
                    <span className="block text-[12px] tabular-nums text-taupe-500">{formatShortDate(o.createdAt, lang)}</span>
                  </span>
                  <StatusPill status={o.status} />
                  <Money amount={o.totals.total} currency={o.currency} className="w-[84px] text-end text-[13px] font-semibold text-cocoa-900" />
                  <ChevronRight className="size-4 shrink-0 text-taupe-500 rtl:-scale-x-100" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
