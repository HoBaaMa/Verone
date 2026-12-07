import { useMemo, useState } from "react";
import { ExternalLink, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { BrandError, type Brand, type UpsertBrandRequest } from "@/types";
import { adminBrandService } from "@/services";
import { brandHref } from "@/config/brands";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useBrandStore } from "@/store/brandStore";
import { useCatalogRecords } from "@/store/catalogStore";
import { Card } from "../components/ui";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { SlideOver } from "../components/SlideOver";
import { Field, inputClass, SelectInput, Switch } from "../components/form";
import { ImageField, LocalizedInput } from "../components/fields";
import { useAdminT } from "../i18n";
import { DAY_MS, EGP_PER_USD } from "../lib";
import { slugify, SLUG_PATTERN } from "../productForm";
import { useAdminOrders } from "../store";
import { toast } from "../toast";

const HEX = /^#[0-9a-f]{6}$/i;
const EMPTY: UpsertBrandRequest = {
  slug: "",
  name: "",
  tagline: { en: "", ar: "" },
  story: { en: "", ar: "" },
  origin: "",
  accentColor: "#4A322E",
  logoUrl: undefined,
  featured: false,
  active: true,
};

/** Item revenue per brand over the last 90 days, in USD-equivalent. */
function useBrandRevenue() {
  const orders = useAdminOrders();
  return useMemo(() => {
    const since = Date.now() - 90 * DAY_MS;
    const totals: Record<string, number> = {};
    let all = 0;
    for (const o of orders) {
      if (o.status === "cancelled" || new Date(o.createdAt).getTime() < since) continue;
      for (const item of o.items) {
        const unit = item.prices[o.currency]?.price ?? item.prices.USD.price;
        const value = (unit * item.quantity) / (o.currency === "EGP" ? EGP_PER_USD : 1);
        totals[item.brand] = (totals[item.brand] ?? 0) + value;
        all += value;
      }
    }
    return { totals, all: all || 1 };
  }, [orders]);
}

export default function AdminBrandsPage() {
  const { t, fmt } = useAdminT();
  const b = t.brands;
  const brands = useBrandStore((s) => s.brands);
  const records = useCatalogRecords();
  const revenue = useBrandRevenue();
  const [editing, setEditing] = useState<Brand | "new" | null>(null);
  const [deleting, setDeleting] = useState<Brand | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of records) c[r.brand] = (c[r.brand] ?? 0) + 1;
    return c;
  }, [records]);
  const sorted = [...brands].sort((x, y) => x.name.localeCompare(y.name));

  const toggleFeatured = async (brand: Brand) => {
    const { id: _id, ...input } = brand;
    await adminBrandService.updateBrand(brand.id, { ...input, featured: !brand.featured });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-medium leading-tight tracking-[-0.04em] text-cocoa-900">{b.title}</h1>
          <p className="mt-1 text-[14px] text-taupe-600">
            {b.lead} <span className="tabular-nums">· {fmt(b.count, { n: brands.length })}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="flex h-10 items-center gap-1.5 rounded-full bg-cocoa-900 ps-3.5 pe-4.5 text-[13.5px] font-medium text-white shadow-[0_8px_20px_-10px_rgb(44_26_25/0.6)] hover:bg-cocoa-700"
        >
          <Plus className="size-4" strokeWidth={2} />
          {b.add}
        </button>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {sorted.map((brand) => {
          const share = ((revenue.totals[brand.name] ?? 0) / revenue.all) * 100;
          return (
            <li key={brand.id}>
              <Card as="article" className={cn("flex h-full flex-col overflow-hidden", !brand.active && "opacity-70")}>
                <div className="relative grid h-28 place-items-center" style={{ backgroundColor: `${brand.accentColor}14` }}>
                  <span className="absolute inset-x-0 top-0 h-1.5" style={{ backgroundColor: brand.accentColor }} />
                  {brand.logoUrl ? (
                    <img src={brand.logoUrl} alt="" className="h-20 w-auto mix-blend-multiply" />
                  ) : (
                    <span dir="ltr" className="text-[26px] font-semibold tracking-[-0.03em]" style={{ color: brand.accentColor }}>
                      {brand.name}
                    </span>
                  )}
                  <div className="absolute start-3 top-4 flex gap-1.5">
                    {brand.origin && (
                      <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-medium text-cocoa-700 ring-1 ring-cream-200">
                        {brand.origin}
                      </span>
                    )}
                    {!brand.active && (
                      <span className="rounded-full bg-cocoa-900 px-2 py-0.5 text-[11px] font-medium text-white">{b.inactive}</span>
                    )}
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 dir="ltr" className="truncate text-[17px] font-semibold tracking-tight text-cocoa-900 rtl:text-end">
                        {brand.name}
                      </h2>
                      <p className="mt-0.5 text-[12.5px] tabular-nums text-taupe-500">
                        {fmt(b.skus, { n: counts[brand.name] ?? 0 })}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void toggleFeatured(brand)}
                      aria-pressed={brand.featured}
                      className={cn(
                        "flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium transition-colors",
                        brand.featured ? "bg-cocoa-900 text-white" : "bg-cream-100 text-taupe-600 hover:text-cocoa-900",
                      )}
                    >
                      <Star className={cn("size-3", brand.featured && "fill-current")} />
                      {b.featured}
                    </button>
                  </div>
                  <div className="mt-4" title={b.revenueHint}>
                    <div className="flex justify-between text-[12px]">
                      <span className="text-taupe-600">{b.revenueShare}</span>
                      <span dir="ltr" className="font-semibold tabular-nums text-cocoa-900">
                        {share.toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-cream-200">
                      <div className="h-full rounded-full" style={{ width: `${share}%`, backgroundColor: brand.accentColor }} />
                    </div>
                  </div>
                  <div className="mt-5 flex items-center gap-1 border-t border-cream-200 pt-3">
                    <button
                      type="button"
                      onClick={() => setEditing(brand)}
                      className="flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-cocoa-900 hover:bg-cream-100"
                    >
                      <Pencil className="size-3.5" strokeWidth={1.75} />
                      {b.edit}
                    </button>
                    {brand.active && (
                      <Link
                        to={brandHref(brand.slug)}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={b.viewPage}
                        title={b.viewPage}
                        className="flex size-9 items-center justify-center rounded-full text-taupe-600 hover:bg-cream-100 hover:text-cocoa-900"
                      >
                        <ExternalLink className="size-3.5" strokeWidth={1.75} />
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleting(brand)}
                      aria-label={b.delete}
                      title={b.delete}
                      className="ms-auto flex size-9 items-center justify-center rounded-full text-taupe-600 hover:bg-sale/10 hover:text-[#b8343a]"
                    >
                      <Trash2 className="size-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>

      <BrandEditor brand={editing} onClose={() => setEditing(null)} />
      <DeleteBrand
        brand={deleting}
        count={deleting ? (counts[deleting.name] ?? 0) : 0}
        others={sorted.filter((x) => x.id !== deleting?.id)}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

function BrandEditor({ brand, onClose }: { brand: Brand | "new" | null; onClose: () => void }) {
  const { t, fmt } = useAdminT();
  const b = t.brands;
  const isNew = brand === "new";
  const open = brand !== null;
  const key = brand === "new" ? "new" : brand?.id ?? "closed";
  return (
    <SlideOver
      open={open}
      onClose={onClose}
      closeLabel={t.drawer.close}
      title={isNew ? b.newTitle : brand ? fmt(b.editTitle, { name: brand.name }) : ""}
    >
      {open && <BrandForm key={key} brand={isNew ? null : brand} onDone={onClose} />}
    </SlideOver>
  );
}

function BrandForm({ brand, onDone }: { brand: Brand | null; onDone: () => void }) {
  const { t, fmt } = useAdminT();
  const b = t.brands;
  const allBrands = useBrandStore((s) => s.brands);
  const origins = useMemo(
    () => [...new Set(allBrands.map((x) => x.origin).filter(Boolean))],
    [allBrands],
  );
  const [form, setForm] = useState<UpsertBrandRequest>(() => {
    if (!brand) return EMPTY;
    const { id: _id, ...rest } = brand;
    return rest;
  });
  const [slugTouched, setSlugTouched] = useState(!!brand);
  const [errors, setErrors] = useState<Partial<Record<"name" | "slug" | "color", string>>>({});
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<UpsertBrandRequest>) => setForm((f) => ({ ...f, ...patch }));

  const save = async () => {
    const e: typeof errors = {};
    if (!form.name.trim()) e.name = b.errName;
    if (!SLUG_PATTERN.test(form.slug)) e.slug = t.editor.errSlug;
    if (!HEX.test(form.accentColor)) e.color = b.errColor;
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const input = { ...form, name: form.name.trim(), origin: form.origin.trim() };
      const saved = brand
        ? await adminBrandService.updateBrand(brand.id, input)
        : await adminBrandService.createBrand(input);
      toast(fmt(brand ? t.toast.updated : t.toast.created, { name: saved.name }));
      onDone();
    } catch (err) {
      if (err instanceof BrandError && err.code === "name_taken") setErrors({ name: b.errNameTaken });
      else if (err instanceof BrandError && err.code === "slug_taken") setErrors({ slug: b.errSlugTaken });
      else toast(t.toast.error, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        void save();
      }}
      className="grid gap-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="brand-name" label={b.name} error={errors.name} hint={brand ? b.nameHint : undefined}>
          <input
            id="brand-name"
            dir="ltr"
            value={form.name}
            onChange={(ev) => set({ name: ev.target.value, ...(slugTouched ? {} : { slug: slugify(ev.target.value) }) })}
            aria-invalid={!!errors.name}
            className={inputClass(errors.name)}
          />
        </Field>
        <Field id="brand-slug" label={b.slug} error={errors.slug}>
          <input
            id="brand-slug"
            dir="ltr"
            value={form.slug}
            onChange={(ev) => {
              setSlugTouched(true);
              set({ slug: ev.target.value.toLowerCase().replace(/\s+/g, "-") });
            }}
            aria-invalid={!!errors.slug}
            className={cn(inputClass(errors.slug), "tabular-nums")}
          />
        </Field>
      </div>
      <Field id="brand-origin" label={b.origin}>
        <input
          id="brand-origin"
          list="brand-origins"
          value={form.origin}
          placeholder={b.originPlaceholder}
          onChange={(ev) => set({ origin: ev.target.value })}
          className={inputClass()}
        />
        <datalist id="brand-origins">
          {origins.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      </Field>
      <ImageField
        label={b.logo}
        hint={b.logoHint}
        value={form.logoUrl ?? ""}
        onChange={(url) => set({ logoUrl: url || undefined })}
        aspect="aspect-[195/103] max-w-[260px]"
        maxSide={600}
        fit="contain"
        labels={{ url: t.content.imageUrl, upload: t.content.upload, uploading: t.content.uploading, clear: b.removeLogo, invalid: t.editor.errImageUrl }}
      />
      <Field id="brand-color" label={b.color} hint={b.colorHint} error={errors.color}>
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={HEX.test(form.accentColor) ? form.accentColor : "#4a322e"}
            onChange={(ev) => set({ accentColor: ev.target.value.toUpperCase() })}
            aria-label={b.color}
            className="size-11 shrink-0 cursor-pointer rounded-xl border border-cream-200 bg-white p-1"
          />
          <input
            id="brand-color"
            dir="ltr"
            value={form.accentColor}
            onChange={(ev) => set({ accentColor: ev.target.value.trim() })}
            aria-invalid={!!errors.color}
            className={cn(inputClass(errors.color), "max-w-[140px] font-medium uppercase tabular-nums")}
          />
          <span className="h-11 flex-1 rounded-xl" style={{ backgroundColor: HEX.test(form.accentColor) ? form.accentColor : "transparent" }} />
        </div>
      </Field>
      <LocalizedInput label={b.tagline} value={form.tagline} onChange={(tagline) => set({ tagline })} />
      <LocalizedInput label={b.story} value={form.story} onChange={(story) => set({ story })} multiline />
      <div className="grid gap-4 rounded-2xl bg-cream-50 p-4">
        <Switch checked={form.active} onChange={(active) => set({ active })} label={b.active} description={b.activeHint} />
        <Switch checked={form.featured} onChange={(featured) => set({ featured })} label={b.featured} description={b.featuredHint} />
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onDone} className="h-11 rounded-full px-5 text-[13.5px] font-medium text-cocoa-900 hover:bg-cream-100">
          {t.common.cancel}
        </button>
        <button type="submit" disabled={saving} className="h-11 rounded-full bg-cocoa-900 px-5 text-[13.5px] font-semibold text-white hover:bg-cocoa-700 disabled:opacity-60">
          {saving ? t.editor.saving : brand ? b.save : b.create}
        </button>
      </div>
    </form>
  );
}

function DeleteBrand({
  brand,
  count,
  others,
  onClose,
}: {
  brand: Brand | null;
  count: number;
  others: Brand[];
  onClose: () => void;
}) {
  const { t, fmt } = useAdminT();
  const b = t.brands;
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const reassignTo = target || others[0]?.name || "";

  const confirm = async () => {
    if (!brand) return;
    setBusy(true);
    try {
      await adminBrandService.deleteBrand(brand.id, count ? { reassignTo } : undefined);
      toast(fmt(t.toast.deleted, { name: brand.name }));
      onClose();
    } catch {
      toast(t.toast.error, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog
      open={!!brand}
      title={brand ? fmt(b.deleteTitle, { name: brand.name }) : ""}
      body={
        count > 0 && brand ? (
          <div className="grid gap-3">
            <p>{fmt(b.deleteBlocked, { n: count, name: brand.name })}</p>
            <Field id="reassign" label={b.reassignTo}>
              <SelectInput id="reassign" value={reassignTo} onChange={setTarget}>
                {others.map((o) => (
                  <option key={o.id} value={o.name}>
                    {o.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
          </div>
        ) : (
          b.deleteBody
        )
      }
      confirmLabel={count > 0 ? fmt(b.deleteAndMove, { n: count }) : b.delete}
      busy={busy || (count > 0 && !reassignTo)}
      onConfirm={() => void confirm()}
      onCancel={onClose}
    />
  );
}
