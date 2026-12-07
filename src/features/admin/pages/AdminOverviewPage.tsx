import { useMemo, useState, type ComponentType, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Coins,
  Info,
  PackagePlus,
  Receipt,
  ShoppingBag,
} from "lucide-react";
import { useBrandStore } from "@/store/brandStore";
import { catalogRecords, toProduct, useCatalogRecords } from "@/store/catalogStore";
import { Link } from "@/i18n/navigation";
import { useInventoryStore } from "@/store/inventoryStore";
import { isCriticalStock, isLowStock, LOW_STOCK_THRESHOLD } from "../config";
import { cn } from "@/lib/cn";
import {
  Card,
  CardHeader,
  Delta,
  Ltr,
  Money,
  PaymentBadge,
  Segmented,
  StatusPill,
} from "../components/ui";
import { RevenueChart, type ChartPoint } from "../components/RevenueChart";
import { useAdminT } from "../i18n";
import {
  ACTIVE_STATUSES,
  customerName,
  DAY_MS,
  EGP_PER_USD,
  formatShortDate,
  matchesCurrency,
  reportingCurrency,
  valueIn,
} from "../lib";
import { useAdminOrders, useAdminSession, useAdminUi } from "../store";
import type { AdminOrder } from "../types";

type Range = "7" | "30" | "90";

const pct = (now: number, prev: number) =>
  prev === 0 ? (now > 0 ? 100 : 0) : ((now - prev) / prev) * 100;

function startOfDay(ts: number) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function KpiCard({
  icon: Icon,
  label,
  value,
  delta,
  foot,
  note,
  tone = "default",
  to,
}: {
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  label: string;
  value: ReactNode;
  delta?: number;
  foot: ReactNode;
  /** Muted footnote, e.g. how combined currencies were converted. */
  note?: ReactNode;
  tone?: "default" | "warn";
  /** Makes the whole card a link (e.g. to the matching filtered list). */
  to?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium text-taupe-600">{label}</p>
        <span
          className={cn(
            "flex size-8 items-center justify-center rounded-full",
            tone === "warn" ? "bg-honey/15 text-[#9a6614]" : "bg-cream-100 text-cocoa-700",
          )}
        >
          <Icon className="size-4" strokeWidth={1.75} />
        </span>
      </div>
      <div className="mt-4 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <p className="text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-cocoa-900">
          {value}
        </p>
        {delta !== undefined && <Delta value={delta} />}
      </div>
      <div className="mt-3 text-[12.5px] text-taupe-500">{foot}</div>
      {note && (
        <p className="mt-3 flex gap-1.5 border-t border-cream-200 pt-3 text-[11.5px] leading-snug text-taupe-500">
          <Info className="mt-px size-3.5 shrink-0 text-sand-400" strokeWidth={1.75} aria-hidden />
          {note}
        </p>
      )}
    </>
  );
  if (to)
    return (
      <Link
        to={to}
        className="group rounded-[20px] outline-none focus-visible:ring-2 focus-visible:ring-cocoa-900/30"
      >
        <Card className="flex h-full flex-col p-5 transition-[border-color,box-shadow] group-hover:border-sand-300 group-hover:shadow-[0_1px_2px_rgb(44_26_25/0.04),0_16px_36px_-18px_rgb(44_26_25/0.28)]">
          {body}
        </Card>
      </Link>
    );
  return <Card className="flex flex-col p-5">{body}</Card>;
}

/** Native-currency breakdown shown under combined "All" figures. */
function CurrencySplit({ egp, usd }: { egp: number; usd: number }) {
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-0.5">
      <Money amount={Math.round(egp)} currency="EGP" />
      <span className="text-sand-400">·</span>
      <Money amount={Math.round(usd)} currency="USD" />
    </span>
  );
}

function RestockRow({ productId, units }: { productId: string; units: number }) {
  const { t, lang, fmt } = useAdminT();
  const restock = useInventoryStore((s) => s.restock);
  const [amount, setAmount] = useState("24");
  const [done, setDone] = useState<number | null>(null);
  const record = catalogRecords().find((x) => x.id === productId);
  if (!record) return null;
  const p = toProduct(record, lang);
  const critical = isCriticalStock(units);

  const submit = () => {
    const n = Math.round(Number(amount));
    if (!Number.isFinite(n) || n <= 0) return;
    restock(productId, n);
    setDone(n);
    window.setTimeout(() => setDone(null), 2200);
  };

  return (
    <li className="flex items-center gap-3 px-5 py-3 sm:px-6">
      <img
        src={p.images[0]?.url}
        alt=""
        className="size-11 shrink-0 rounded-xl border border-cream-200 bg-cream-50 object-cover"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13.5px] font-medium text-cocoa-900">{p.name}</p>
        <div className="mt-1 flex items-center gap-2">
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-cream-200">
            <div
              className={cn("h-full rounded-full", critical ? "bg-sale" : "bg-honey")}
              style={{ width: `${Math.min(100, (units / LOW_STOCK_THRESHOLD) * 100)}%` }}
            />
          </div>
          <span
            className={cn(
              "text-[12px] font-medium tabular-nums",
              critical ? "text-[#b8343a]" : "text-[#9a6614]",
            )}
          >
            {fmt(t.overview.units, { n: units })}
          </span>
        </div>
      </div>
      {done !== null ? (
        <span className="flex h-9 items-center gap-1.5 rounded-full bg-sage/12 px-3 text-[12.5px] font-medium text-[#3f6b3e]">
          <Check className="size-3.5" strokeWidth={2.25} />
          {fmt(t.overview.restocked, { n: done })}
        </span>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex items-center rounded-full border border-cream-200 bg-cream-50 p-0.5"
        >
          <input
            type="number"
            min={1}
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-label={`${t.overview.restock} ${p.name}`}
            className="h-8 w-12 bg-transparent text-center text-[13px] font-medium tabular-nums text-cocoa-900 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="submit"
            className="flex h-8 items-center gap-1 rounded-full bg-cocoa-900 px-3 text-[12px] font-medium text-white transition-colors hover:bg-cocoa-700"
          >
            <PackagePlus className="size-3.5" strokeWidth={2} />
            <span className="hidden sm:inline">{t.overview.restock}</span>
          </button>
        </form>
      )}
    </li>
  );
}

export default function AdminOverviewPage() {
  const { t, lang, fmt } = useAdminT();
  const orders = useAdminOrders();
  const admin = useAdminSession((s) => s.admin);
  const { currency, showOrder } = useAdminUi();
  const stock = useInventoryStore((s) => s.stock);
  const brandList = useBrandStore((s) => s.brands);
  const [range, setRange] = useState<Range>("30");
  const cur = reportingCurrency(currency);
  const money = (n: number) => <Money amount={Math.round(n)} currency={cur} />;

  const scoped = useMemo(
    () => orders.filter((o) => matchesCurrency(o, currency)),
    [orders, currency],
  );

  const kpis = useMemo(() => {
    const now = Date.now();
    const win = (from: number, to: number) =>
      scoped.filter((o) => {
        const ts = new Date(o.createdAt).getTime();
        return ts > now - from * DAY_MS && ts <= now - to * DAY_MS && o.status !== "cancelled";
      });
    const cur30 = win(30, 0);
    const prev30 = win(60, 30);
    const sum = (list: AdminOrder[]) => list.reduce((n, o) => n + valueIn(o, currency), 0);
    const rev = sum(cur30);
    const prevRev = sum(prev30);
    const native = (c: "EGP" | "USD") => {
      const list = cur30.filter((o) => o.currency === c);
      const total = list.reduce((n, o) => n + o.totals.total, 0);
      return { total, aov: list.length ? total / list.length : 0 };
    };
    const egp = native("EGP");
    const usd = native("USD");
    const active = scoped.filter((o) => ACTIVE_STATUSES.includes(o.status));
    const aov = cur30.length ? rev / cur30.length : 0;
    const prevAov = prev30.length ? prevRev / prev30.length : 0;
    return {
      rev,
      revDelta: pct(rev, prevRev),
      egp,
      usd,
      active: active.length,
      pending: active.filter((o) => o.status === "pending").length,
      orderDelta: pct(cur30.length, prev30.length),
      aov,
      aovDelta: pct(aov, prevAov),
      count: cur30.length,
    };
  }, [scoped, currency]);

  const chart = useMemo<ChartPoint[]>(() => {
    const days = Number(range);
    const weekly = days === 90;
    const bucketDays = weekly ? 7 : 1;
    const buckets = Math.ceil(days / bucketDays);
    const end = startOfDay(Date.now()) + DAY_MS;
    const first = end - buckets * bucketDays * DAY_MS;
    const points: ChartPoint[] = Array.from({ length: buckets }, (_, i) => ({
      date: new Date(first + i * bucketDays * DAY_MS).toISOString(),
      endDate: weekly
        ? new Date(first + (i + 1) * bucketDays * DAY_MS - DAY_MS).toISOString()
        : undefined,
      revenue: 0,
      orders: 0,
    }));
    for (const o of scoped) {
      if (o.status === "cancelled") continue;
      const i = Math.floor((new Date(o.createdAt).getTime() - first) / (bucketDays * DAY_MS));
      if (i < 0 || i >= buckets) continue;
      points[i].revenue += valueIn(o, currency);
      points[i].orders += 1;
    }
    return points;
  }, [scoped, currency, range]);

  const rangeTotals = useMemo(
    () =>
      chart.reduce((a, p) => ({ revenue: a.revenue + p.revenue, orders: a.orders + p.orders }), {
        revenue: 0,
        orders: 0,
      }),
    [chart],
  );

  const records = useCatalogRecords();
  const lowStock = useMemo(
    () =>
      records
        .map((p) => ({ id: p.id, units: stock[p.id] ?? 0 }))
        .filter((p) => isLowStock(p.units))
        .sort((a, b) => a.units - b.units),
    [stock, records],
  );

  const brands = useMemo(() => {
    const since = Date.now() - 30 * DAY_MS;
    const totals = new Map<string, { revenue: number; orders: Set<string> }>();
    for (const o of scoped) {
      if (o.status === "cancelled" || new Date(o.createdAt).getTime() < since) continue;
      for (const item of o.items) {
        const unit = item.prices[o.currency]?.price ?? item.prices.USD.price;
        const line = unit * item.quantity;
        const value = currency === "ALL" && o.currency === "EGP" ? line / EGP_PER_USD : line;
        const entry = totals.get(item.brand) ?? { revenue: 0, orders: new Set<string>() };
        entry.revenue += value;
        entry.orders.add(o.number);
        totals.set(item.brand, entry);
      }
    }
    const all = [...totals.values()].reduce((n, b) => n + b.revenue, 0) || 1;
    return [...totals.entries()]
      .map(([name, b]) => {
        // Accent colours and logos come from Brands, so edits there recolour these bars.
        const meta = brandList.find((x) => x.name === name);
        return {
          name,
          logo: meta?.logoUrl,
          color: meta?.accentColor ?? "#4a322e",
          revenue: b.revenue,
          orders: b.orders.size,
          share: (b.revenue / all) * 100,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);
  }, [scoped, currency, brandList]);

  const recent = scoped.slice(0, 6);
  const fxNote = fmt(t.overview.fxNote, { rate: EGP_PER_USD });
  const firstName = admin?.name.split(" ")[0] ?? "";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-taupe-500">
            {fmt(t.overview.greeting, { name: firstName })}
          </p>
          <h1 className="mt-1 text-[32px] font-medium leading-tight tracking-[-0.04em] text-cocoa-900">
            {t.overview.title}
          </h1>
          <p className="mt-1 text-[14px] text-taupe-600">{t.overview.lead}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Coins}
          label={t.overview.grossRevenue}
          value={money(kpis.rev)}
          delta={kpis.revDelta}
          foot={
            currency === "ALL" ? (
              <CurrencySplit egp={kpis.egp.total} usd={kpis.usd.total} />
            ) : (
              fmt(t.overview.vsPrev, { days: 30 })
            )
          }
          note={currency === "ALL" && fxNote}
        />
        <KpiCard
          icon={ShoppingBag}
          label={t.overview.activeOrders}
          value={kpis.active}
          delta={kpis.orderDelta}
          foot={fmt(t.overview.awaitingAction, { n: kpis.pending })}
        />
        <KpiCard
          icon={Receipt}
          label={t.overview.aov}
          value={money(kpis.aov)}
          delta={kpis.aovDelta}
          foot={
            currency === "ALL" ? (
              <CurrencySplit egp={kpis.egp.aov} usd={kpis.usd.aov} />
            ) : (
              fmt(t.overview.vsPrev, { days: 30 })
            )
          }
          note={currency === "ALL" && fxNote}
        />
        <KpiCard
          icon={AlertTriangle}
          label={t.overview.lowStockSkus}
          value={lowStock.length}
          tone={lowStock.length ? "warn" : "default"}
          foot={fmt(t.overview.needRestock, { n: LOW_STOCK_THRESHOLD })}
          to="/admin/products?stock=low"
        />
      </div>

      <Card className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5 sm:px-6">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-cocoa-900">
              {t.overview.revenueOrders}
            </h2>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="text-[24px] font-semibold tracking-[-0.03em] tabular-nums text-cocoa-900">
                {money(rangeTotals.revenue)}
              </span>
              <span className="text-[13px] tabular-nums text-taupe-600">
                {fmt(t.overview.orderCount, { n: rangeTotals.orders })}
              </span>
            </p>
          </div>
          <Segmented<Range>
            label={t.overview.revenueOrders}
            value={range}
            onChange={setRange}
            options={[
              { value: "7", label: "7D" },
              { value: "30", label: "30D" },
              { value: "90", label: "90D" },
            ]}
          />
        </div>
        <div className="px-3 pt-4 sm:px-4">
          <RevenueChart data={chart} currency={cur} />
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardHeader
            title={t.overview.recentOrders}
            action={
              <Link
                to="/admin/orders"
                className="group flex items-center gap-1 text-[13px] font-medium text-taupe-600 hover:text-cocoa-900"
              >
                {t.overview.viewAll}
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100" />
              </Link>
            }
          />
          <ul className="mt-3 divide-y divide-cream-200 border-t border-cream-200">
            {recent.map((o) => (
              <li key={o.number}>
                <button
                  type="button"
                  onClick={() => showOrder(o.number)}
                  className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3 text-start transition-colors hover:bg-cream-50 sm:grid-cols-[minmax(0,1.3fr)_auto_auto_auto] sm:px-6"
                >
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-medium text-cocoa-900">
                      <Ltr>{o.number}</Ltr>
                    </span>
                    <span className="block truncate text-[12.5px] text-taupe-500">
                      {customerName(o)} · {formatShortDate(o.createdAt, lang)}
                    </span>
                  </span>
                  <span className="hidden sm:block">
                    <PaymentBadge order={o} />
                  </span>
                  <span className="text-end text-[13.5px] font-medium text-cocoa-900">
                    <Money amount={o.totals.total} currency={o.currency} />
                  </span>
                  <span className="col-span-2 sm:col-span-1 sm:justify-self-end">
                    <StatusPill status={o.status} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="flex flex-col">
          <CardHeader
            title={t.overview.lowStockAlerts}
            action={
              lowStock.length > 0 && (
                <span className="rounded-full bg-honey/15 px-2 py-0.5 text-[12px] font-semibold tabular-nums text-[#9a6614]">
                  {lowStock.length}
                </span>
              )
            }
          />
          {lowStock.length ? (
            <ul className="mt-3 divide-y divide-cream-200 border-t border-cream-200">
              {lowStock.map((p) => (
                <RestockRow key={p.id} productId={p.id} units={p.units} />
              ))}
            </ul>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-12 text-center">
              <span className="flex size-10 items-center justify-center rounded-full bg-sage/12 text-[#3f6b3e]">
                <Check className="size-4" strokeWidth={2.25} />
              </span>
              <p className="text-[13.5px] text-taupe-600">{t.overview.allStocked}</p>
            </div>
          )}
        </Card>
      </div>

      <Card className="pb-6">
        <CardHeader title={t.overview.topBrands} />
        <ul className="mt-5 grid gap-5 px-5 sm:px-6 md:grid-cols-2 xl:grid-cols-3">
          {brands.map((b) => (
            <li key={b.name} className="rounded-2xl border border-cream-200 bg-cream-50/60 p-4">
              <div className="flex items-center gap-3">
                {b.logo ? (
                  <img
                    src={b.logo}
                    alt={b.name}
                    className="h-10 w-[76px] rounded-lg bg-white object-contain ring-1 ring-cream-200"
                  />
                ) : (
                  <span className="flex h-10 w-[76px] items-center justify-center rounded-lg bg-white text-[13px] font-semibold ring-1 ring-cream-200">
                    {b.name}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-cocoa-900" dir="ltr">
                    {b.name}
                  </p>
                  <p className="text-[12px] tabular-nums text-taupe-500">
                    {fmt(t.overview.orderCount, { n: b.orders })}
                  </p>
                </div>
                <p className="text-[14px] font-semibold tabular-nums text-cocoa-900">
                  {money(b.revenue)}
                </p>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-cream-200">
                <div
                  className="h-full rounded-full transition-[width] duration-700"
                  style={{ width: `${b.share}%`, backgroundColor: b.color }}
                />
              </div>
              <p className="mt-2 text-[12px] tabular-nums text-taupe-600">
                {fmt(t.overview.ofRevenue, { p: b.share.toFixed(1) })}
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
