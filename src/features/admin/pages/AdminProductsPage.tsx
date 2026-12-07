import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import {
  ExternalLink,
  PackageCheck,
  PackageX,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  ADMIN_LOW_STOCK,
  type AdminMerchFilter,
  type AdminProduct,
  type AdminProductQuery,
  type AdminProductSort,
  type AdminStockFilter,
  type CollectionId,
} from "@/types";
import { adminProductService } from "@/services";
import { Link } from "@/i18n/navigation";
import { useAsync } from "@/lib/useAsync";
import { discountPercent, pricePoint } from "@/lib/pricing";
import { cn } from "@/lib/cn";
import { useCatalogRevision } from "@/store/catalogStore";
import { LOW_STOCK_THRESHOLD } from "@/store/inventoryStore";
import { Card, FilterSelect, Ltr, Money } from "../components/ui";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { StockStepper } from "../components/StockStepper";
import { useAdminT } from "../i18n";
import { categoryLabel, COLLECTION_IDS, collectionLabel } from "../productForm";
import { toast } from "../toast";

/** Units restocked when "Mark in stock" hits a product at zero. */
const BULK_RESTOCK_UNITS = 24;

const SORTS: AdminProductSort[] = ["updated", "best-selling", "price-asc", "price-desc", "stock-asc"];

function useProductFilters() {
  const [params, setParams] = useSearchParams();
  const query: AdminProductQuery = {
    search: params.get("q") ?? "",
    brand: params.get("brand") ?? undefined,
    collection: (params.get("collection") as CollectionId) || undefined,
    stock: (params.get("stock") as AdminStockFilter) || "all",
    merch: (params.get("merch") as AdminMerchFilter) || "all",
    sort: SORTS.includes(params.get("sort") as AdminProductSort)
      ? (params.get("sort") as AdminProductSort)
      : "updated",
  };
  const set = (key: string, value: string | undefined, neutral = "all") =>
    setParams(
      (p) => {
        if (!value || value === neutral) p.delete(key);
        else p.set(key, value);
        return p;
      },
      { replace: true },
    );
  const clear = () =>
    setParams(
      (p) => {
        for (const k of ["q", "brand", "collection", "stock", "merch"]) p.delete(k);
        return p;
      },
      { replace: true },
    );
  const active =
    !!query.search || !!query.brand || !!query.collection || query.stock !== "all" || query.merch !== "all";
  return { query, set, clear, active };
}

function StockPill({ product }: { product: AdminProduct }) {
  const { t, fmt } = useAdminT();
  const n = product.stock;
  const tone =
    n === 0
      ? "bg-sale/10 text-[#b8343a] ring-sale/25"
      : n <= ADMIN_LOW_STOCK
        ? "bg-sale/[0.07] text-[#b8343a] ring-sale/20"
        : n <= LOW_STOCK_THRESHOLD
          ? "bg-honey/12 text-[#9a6614] ring-honey/25"
          : "bg-sage/12 text-[#3f6b3e] ring-sage/25";
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-semibold tabular-nums ring-1 ring-inset",
        tone,
      )}
    >
      {n === 0 ? t.products.soldOut : fmt(t.products.units, { n })}
    </span>
  );
}

function Badges({ product }: { product: AdminProduct }) {
  const { t } = useAdminT();
  return (
    <div className="flex flex-wrap gap-1">
      {product.isBestSeller && (
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-cocoa-900 px-2 py-0.5 text-[11px] font-medium text-white">
          <Star className="size-2.5 fill-current" aria-hidden />
          {t.products.badgeBest}
        </span>
      )}
      {product.isNew && (
        <span className="whitespace-nowrap rounded-full bg-cream-100 px-2 py-0.5 text-[11px] font-medium text-cocoa-700 ring-1 ring-inset ring-sand-300">
          {t.products.badgeNew}
        </span>
      )}
      {!product.inStock && (
        <span className="whitespace-nowrap rounded-full bg-cream-50 px-2 py-0.5 text-[11px] font-medium text-taupe-600 ring-1 ring-inset ring-cream-200">
          {t.products.badgeHidden}
        </span>
      )}
    </div>
  );
}

function UsdPrice({ product }: { product: AdminProduct }) {
  const usd = product.prices.USD;
  const off = discountPercent(usd);
  return (
    <div className="flex flex-col items-end gap-0.5">
      <span className="flex items-center gap-1.5">
        {off > 0 && (
          <Ltr className="rounded-full bg-sale/10 px-1.5 py-px text-[10.5px] font-semibold text-[#b8343a]">
            −{off}%
          </Ltr>
        )}
        <Money amount={usd.price} currency="USD" className="font-semibold text-cocoa-900" />
      </span>
      {off > 0 && (
        <Money
          amount={usd.compareAtPrice!}
          currency="USD"
          className="text-[12px] text-taupe-500 line-through"
        />
      )}
    </div>
  );
}

function EgpPrice({ product }: { product: AdminProduct }) {
  const { t } = useAdminT();
  const egp = product.prices.EGP;
  const shown = pricePoint(product.prices, "EGP");
  return (
    <div className="flex flex-col items-end gap-0.5">
      <Money
        amount={shown.price}
        currency="EGP"
        className={egp ? "font-medium text-cocoa-900" : "text-taupe-500"}
      />
      {egp?.compareAtPrice ? (
        <Money
          amount={egp.compareAtPrice}
          currency="EGP"
          className="text-[12px] text-taupe-500 line-through"
        />
      ) : (
        !egp && (
          <span className="text-[11px] text-taupe-500" title={t.products.noEgpHint}>
            {t.products.noEgp}
          </span>
        )
      )}
    </div>
  );
}

function RowCheckbox({
  checked,
  indeterminate,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <input
      type="checkbox"
      checked={checked}
      ref={(el) => {
        if (el) el.indeterminate = !!indeterminate;
      }}
      onChange={(e) => onChange(e.target.checked)}
      onClick={(e) => e.stopPropagation()}
      aria-label={label}
      className="size-[18px] cursor-pointer appearance-none rounded-[5px] border border-sand-400 bg-white bg-center bg-no-repeat transition-colors checked:border-cocoa-900 checked:bg-cocoa-900 checked:bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22white%22 stroke-width=%223.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22><path d=%22M20 6 9 17l-5-5%22/></svg>')] checked:bg-[length:12px] indeterminate:border-cocoa-900 indeterminate:bg-cocoa-900 indeterminate:bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22white%22 stroke-width=%223.5%22 stroke-linecap=%22round%22><path d=%22M6 12h12%22/></svg>')] indeterminate:bg-[length:12px] hover:border-cocoa-700"
    />
  );
}

function RowActions({ product, onDelete }: { product: AdminProduct; onDelete: () => void }) {
  const { t } = useAdminT();
  const iconBtn =
    "flex size-8 items-center justify-center rounded-full text-taupe-600 transition-colors hover:bg-cream-100 hover:text-cocoa-900";
  return (
    <div className="flex items-center justify-end gap-0.5">
      <Link
        to={`/admin/products/${product.id}/edit`}
        className={iconBtn}
        aria-label={t.products.edit}
        title={t.products.edit}
      >
        <Pencil className="size-[15px]" strokeWidth={1.75} />
      </Link>
      <Link
        to={`/product/${product.slug}`}
        target="_blank"
        rel="noreferrer"
        className={iconBtn}
        aria-label={t.products.view}
        title={t.products.view}
      >
        <ExternalLink className="size-[15px]" strokeWidth={1.75} />
      </Link>
      <button
        type="button"
        onClick={onDelete}
        className={cn(iconBtn, "hover:bg-sale/10 hover:text-[#b8343a]")}
        aria-label={t.products.delete}
        title={t.products.delete}
      >
        <Trash2 className="size-[15px]" strokeWidth={1.75} />
      </button>
    </div>
  );
}

export default function AdminProductsPage() {
  const { t, lang, fmt } = useAdminT();
  const { query, set, clear, active } = useProductFilters();
  const revision = useCatalogRevision();
  const key = JSON.stringify(query);
  const { data } = useAsync(() => adminProductService.listAdminProducts(query), [key, revision]);
  const { data: brands } = useAsync(() => adminProductService.listBrands(), [revision]);
  const { data: all } = useAsync(() => adminProductService.listAdminProducts(), [revision]);
  const rows = useMemo(() => data?.items ?? [], [data]);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState<AdminProduct[] | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);

  // Drop selections for products that no longer exist.
  useEffect(() => {
    if (!all) return;
    const ids = new Set(all.items.map((p) => p.id));
    setSelected((s) => {
      const next = new Set([...s].filter((id) => ids.has(id)));
      return next.size === s.size ? s : next;
    });
  }, [all]);

  const name = (p: AdminProduct) => p.translations[lang].name || p.translations.en.name;
  const selectedProducts = (all?.items ?? []).filter((p) => selected.has(p.id));
  const allVisibleSelected = rows.length > 0 && rows.every((p) => selected.has(p.id));
  const someVisibleSelected = rows.some((p) => selected.has(p.id));

  const toggle = (id: string, on: boolean) =>
    setSelected((s) => {
      const next = new Set(s);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const toggleAll = (on: boolean) =>
    setSelected((s) => {
      const next = new Set(s);
      for (const p of rows) on ? next.add(p.id) : next.delete(p.id);
      return next;
    });

  const run = async (action: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try {
      await action();
      toast(message);
      return true;
    } catch {
      toast(t.toast.error, "error");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const bulk = {
    inStock: async () => {
      const ids = selectedProducts.map((p) => p.id);
      const empty = selectedProducts.filter((p) => p.stock === 0).map((p) => p.id);
      await run(async () => {
        await adminProductService.bulkUpdateProducts(ids, { inStock: true });
        if (empty.length)
          await adminProductService.bulkUpdateProducts(empty, { stock: BULK_RESTOCK_UNITS });
      }, empty.length
        ? `${fmt(t.toast.bulkUpdated, { n: ids.length })} · ${fmt(t.toast.restocked, { n: empty.length, units: BULK_RESTOCK_UNITS })}`
        : fmt(t.toast.bulkUpdated, { n: ids.length }));
      setSelected(new Set());
    },
    outOfStock: async () => {
      const ids = selectedProducts.map((p) => p.id);
      await run(
        () => adminProductService.bulkUpdateProducts(ids, { inStock: false }),
        fmt(t.toast.bulkUpdated, { n: ids.length }),
      );
      setSelected(new Set());
    },
    flag: async (flag: "isBestSeller" | "isNew") => {
      const ids = selectedProducts.map((p) => p.id);
      // Toggle as a group: if every product has the flag, clear it; otherwise set it.
      const value = !selectedProducts.every((p) => p[flag]);
      await run(
        () => adminProductService.bulkUpdateProducts(ids, { [flag]: value }),
        fmt(t.toast.bulkUpdated, { n: ids.length }),
      );
      setSelected(new Set());
    },
  };

  const doDelete = async () => {
    if (!confirmDelete) return;
    const targets = confirmDelete;
    const ok = await run(
      () =>
        targets.length === 1
          ? adminProductService.deleteProduct(targets[0].id)
          : adminProductService.bulkDeleteProducts(targets.map((p) => p.id)),
      targets.length === 1
        ? fmt(t.toast.deleted, { name: name(targets[0]) })
        : fmt(t.toast.deletedMany, { n: targets.length }),
    );
    if (ok) {
      setSelected((s) => new Set([...s].filter((id) => !targets.some((p) => p.id === id))));
      setConfirmDelete(null);
    }
  };

  const doReset = async () => {
    const ok = await run(() => adminProductService.resetCatalog(), t.toast.reset);
    if (ok) {
      setSelected(new Set());
      setConfirmReset(false);
    }
  };

  const updateStock = (p: AdminProduct, units: number) =>
    adminProductService
      .bulkUpdateProducts([p.id], { stock: units })
      .catch(() => toast(t.toast.error, "error"));

  const productCell = (p: AdminProduct) => (
    <div className="flex min-w-0 items-center gap-3">
      <img
        src={p.images[0]?.url}
        alt=""
        className="size-12 shrink-0 rounded-xl border border-cream-200 bg-cream-50 object-cover"
      />
      <div className="min-w-0">
        <Link
          to={`/admin/products/${p.id}/edit`}
          className="block truncate font-medium text-cocoa-900 hover:underline hover:underline-offset-4"
        >
          {name(p)}
        </Link>
        <p className="truncate text-[12px] text-taupe-500">
          <span dir="ltr">{p.brand}</span> · {p.translations[lang].size || p.translations.en.size}
        </p>
      </div>
    </div>
  );

  return (
    <div className={cn("space-y-6", selected.size > 0 && "pb-28")}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-medium leading-tight tracking-[-0.04em] text-cocoa-900">
            {t.products.title}
          </h1>
          <p className="mt-1 text-[14px] tabular-nums text-taupe-600">
            {fmt(t.products.skuCount, { n: all?.total ?? 0 })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium text-taupe-600 transition-colors hover:bg-cream-100 hover:text-cocoa-900"
          >
            <RotateCcw className="size-3.5" strokeWidth={2} />
            {t.products.reset}
          </button>
          <Link
            to="/admin/products/new"
            className="flex h-10 items-center gap-1.5 rounded-full bg-cocoa-900 ps-3.5 pe-4.5 text-[13.5px] font-medium text-white shadow-[0_8px_20px_-10px_rgb(44_26_25/0.6)] transition-colors hover:bg-cocoa-700"
          >
            <Plus className="size-4" strokeWidth={2} />
            {t.products.add}
          </Link>
        </div>
      </div>

      <Card className="overflow-hidden">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5 px-4 py-4 sm:px-5">
          <div className="relative min-w-[220px] flex-1 basis-full lg:basis-auto">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-taupe-500"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={query.search}
              onChange={(e) => set("q", e.target.value, "")}
              placeholder={t.products.search}
              aria-label={t.products.search}
              className="h-10 w-full rounded-full border border-cream-200 bg-cream-50 ps-10 pe-4 text-[13.5px] text-cocoa-900 outline-none transition-colors placeholder:text-taupe-500 focus:border-sand-400 focus:bg-white"
            />
          </div>
          <FilterSelect
            label={t.products.brand}
            value={query.brand ?? "all"}
            onChange={(v) => set("brand", v)}
            options={[
              { value: "all", label: t.products.allBrands },
              ...(brands ?? []).map((b) => ({ value: b, label: b })),
            ]}
          />
          <FilterSelect
            label={t.products.collection}
            value={query.collection ?? "all"}
            onChange={(v) => set("collection", v)}
            options={[
              { value: "all", label: t.products.allCollections },
              ...COLLECTION_IDS.map((id) => ({ value: id, label: collectionLabel(id, lang) })),
            ]}
          />
          <FilterSelect<AdminStockFilter>
            label={t.products.stock}
            value={query.stock ?? "all"}
            onChange={(v) => set("stock", v)}
            options={[
              { value: "all", label: t.products.stockAll },
              { value: "in", label: t.products.stockIn },
              { value: "low", label: fmt(t.products.stockLow, { n: ADMIN_LOW_STOCK }) },
              { value: "out", label: t.products.stockOut },
            ]}
          />
          <FilterSelect<AdminMerchFilter>
            label={t.products.merch}
            value={query.merch ?? "all"}
            onChange={(v) => set("merch", v)}
            options={[
              { value: "all", label: t.products.merchAll },
              { value: "sale", label: t.products.merchSale },
              { value: "best-seller", label: t.products.merchBest },
              { value: "new", label: t.products.merchNew },
            ]}
          />
          <FilterSelect<AdminProductSort>
            label={t.products.sort}
            value={query.sort ?? "updated"}
            neutral="updated"
            onChange={(v) => set("sort", v, "updated")}
            options={[
              { value: "updated", label: t.products.sortUpdated },
              { value: "best-selling", label: t.products.sortBest },
              { value: "price-asc", label: t.products.sortPriceAsc },
              { value: "price-desc", label: t.products.sortPriceDesc },
              { value: "stock-asc", label: t.products.sortStockAsc },
            ]}
          />
          {active && (
            <button
              type="button"
              onClick={clear}
              className="flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-taupe-600 hover:bg-cream-100 hover:text-cocoa-900"
            >
              <X className="size-3.5" />
              {t.products.clear}
            </button>
          )}
          <span className="ms-auto text-[12.5px] tabular-nums text-taupe-500">
            {fmt(t.products.showing, { n: rows.length })}
          </span>
        </div>

        {/* Bulk actions */}
        {selected.size > 0 && (
          <div
            role="toolbar"
            aria-label={fmt(t.products.selected, { n: selected.size })}
            className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-[860px] flex-wrap items-center gap-2 rounded-[22px] bg-cocoa-900 p-2 ps-4 text-white shadow-[0_24px_60px_-16px_rgb(44_26_25/0.6)] animate-page-in sm:bottom-5 lg:ps-5"
          >
            <span className="me-1 text-[13px] font-semibold tabular-nums">
              {fmt(t.products.selected, { n: selected.size })}
            </span>
            {[
              { label: t.products.bulkInStock, icon: PackageCheck, onClick: bulk.inStock },
              { label: t.products.bulkOutOfStock, icon: PackageX, onClick: bulk.outOfStock },
              { label: t.products.bulkBest, icon: Star, onClick: () => bulk.flag("isBestSeller") },
              { label: t.products.bulkNew, icon: Sparkles, onClick: () => bulk.flag("isNew") },
            ].map(({ label, icon: Icon, onClick }) => (
              <button
                key={label}
                type="button"
                disabled={busy}
                onClick={() => void onClick()}
                className="flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[12.5px] font-medium transition-colors hover:bg-white/20 disabled:opacity-50"
              >
                <Icon className="size-3.5" strokeWidth={1.75} />
                {label}
              </button>
            ))}
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmDelete(selectedProducts)}
              className="flex h-8 items-center gap-1.5 rounded-full bg-[#c43b40] px-3 text-[12.5px] font-medium transition-colors hover:bg-[#a92f34] disabled:opacity-50"
            >
              <Trash2 className="size-3.5" strokeWidth={1.75} />
              {t.products.bulkDelete}
            </button>
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              aria-label={t.products.clearSelection}
              title={t.products.clearSelection}
              className="ms-auto flex size-8 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        {data && rows.length === 0 ? (
          <div className="border-t border-cream-200 px-6 py-16 text-center">
            <p className="text-[14px] text-taupe-600">{t.products.empty}</p>
            {active && (
              <button
                type="button"
                onClick={clear}
                className="mt-3 text-[13px] font-medium text-cocoa-900 underline underline-offset-4"
              >
                {t.products.clear}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[1080px] text-[13.5px]">
                <thead>
                  <tr className="border-y border-cream-200 bg-cream-50/70 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-taupe-500">
                    <th className="w-12 py-3 ps-5">
                      <RowCheckbox
                        checked={allVisibleSelected}
                        indeterminate={!allVisibleSelected && someVisibleSelected}
                        onChange={toggleAll}
                        label={t.products.selectAll}
                      />
                    </th>
                    <th className="px-3 py-3 text-start font-semibold">{t.products.colProduct}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t.products.colCategory}</th>
                    <th className="px-3 py-3 text-end font-semibold">{t.products.colUsd}</th>
                    <th className="px-3 py-3 text-end font-semibold">{t.products.colEgp}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t.products.colStock}</th>
                    <th className="px-3 py-3 text-start font-semibold">{t.products.colStatus}</th>
                    <th className="px-3 py-3 pe-5 text-end font-semibold">{t.products.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {rows.map((p) => (
                    <tr
                      key={p.id}
                      className={cn(
                        "transition-colors hover:bg-cream-50",
                        selected.has(p.id) && "bg-cream-50",
                      )}
                    >
                      <td className="py-3 ps-5">
                        <RowCheckbox
                          checked={selected.has(p.id)}
                          onChange={(on) => toggle(p.id, on)}
                          label={fmt(t.products.selectRow, { name: name(p) })}
                        />
                      </td>
                      <td className="max-w-[320px] px-3 py-3">{productCell(p)}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-taupe-600">
                        {categoryLabel(p.categorySlug, lang)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <UsdPrice product={p} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <EgpPrice product={p} />
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2.5">
                          <StockStepper
                            value={p.stock}
                            name={name(p)}
                            onCommit={(n) => void updateStock(p, n)}
                          />
                          <StockPill product={p} />
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <Badges product={p} />
                      </td>
                      <td className="px-3 py-3 pe-5">
                        <RowActions product={p} onDelete={() => setConfirmDelete([p])} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile & tablet cards */}
            <div className="flex items-center gap-3 border-y border-cream-200 bg-cream-50/70 px-4 py-2.5 lg:hidden">
              <RowCheckbox
                checked={allVisibleSelected}
                indeterminate={!allVisibleSelected && someVisibleSelected}
                onChange={toggleAll}
                label={t.products.selectAll}
              />
              <span className="text-[12px] font-medium text-taupe-600">{t.products.selectAll}</span>
            </div>
            <ul className="divide-y divide-cream-200 lg:hidden">
              {rows.map((p) => (
                <li key={p.id} className={cn("px-4 py-4", selected.has(p.id) && "bg-cream-50")}>
                  <div className="flex items-start gap-3">
                    <div className="pt-3.5">
                      <RowCheckbox
                        checked={selected.has(p.id)}
                        onChange={(on) => toggle(p.id, on)}
                        label={fmt(t.products.selectRow, { name: name(p) })}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        {productCell(p)}
                        <RowActions product={p} onDelete={() => setConfirmDelete([p])} />
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-3 rounded-2xl bg-cream-50 p-3 text-[13px] sm:grid-cols-4">
                        <div>
                          <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-taupe-500">
                            {t.products.colUsd}
                          </p>
                          <div className="[&>div]:items-start">
                            <UsdPrice product={p} />
                          </div>
                        </div>
                        <div>
                          <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-taupe-500">
                            {t.products.colEgp}
                          </p>
                          <div className="[&>div]:items-start">
                            <EgpPrice product={p} />
                          </div>
                        </div>
                        <div className="col-span-2">
                          <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-taupe-500">
                            {t.products.colStock}
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <StockStepper
                              value={p.stock}
                              name={name(p)}
                              onCommit={(n) => void updateStock(p, n)}
                            />
                            <StockPill product={p} />
                          </div>
                        </div>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[12px] text-taupe-500">
                        <span>{categoryLabel(p.categorySlug, lang)}</span>
                        <Badges product={p} />
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <ConfirmDialog
        open={confirmDelete !== null}
        title={
          confirmDelete?.length === 1
            ? fmt(t.products.deleteTitle, { name: name(confirmDelete[0]) })
            : fmt(t.products.deleteManyTitle, { n: confirmDelete?.length ?? 0 })
        }
        body={t.products.deleteBody}
        confirmLabel={t.products.deleteConfirm}
        busy={busy}
        onConfirm={() => void doDelete()}
        onCancel={() => setConfirmDelete(null)}
      />
      <ConfirmDialog
        open={confirmReset}
        tone="neutral"
        title={t.products.resetTitle}
        body={t.products.resetBody}
        confirmLabel={t.products.resetConfirm}
        busy={busy}
        onConfirm={() => void doReset()}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
