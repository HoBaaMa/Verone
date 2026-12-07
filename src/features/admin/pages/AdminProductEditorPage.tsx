import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useBlocker, useParams } from "react-router";
import { ArrowLeft, ExternalLink, Loader2 } from "lucide-react";
import { ProductError, type AdminProduct } from "@/types";
import { adminProductService } from "@/services";
import { Link, useNavigate } from "@/i18n/navigation";
import { useAsync } from "@/lib/useAsync";
import { cn } from "@/lib/cn";
import { Card } from "../components/ui";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ContentCard } from "../components/editor/ContentCard";
import { MediaCard } from "../components/editor/MediaCard";
import { TaxonomyCard } from "../components/editor/TaxonomyCard";
import { InventoryCard, MerchCard, PricingCard } from "../components/editor/SidebarCards";
import type { UpdateForm } from "../components/editor/types";
import { useAdminT } from "../i18n";
import { toFormState, toRequest, validate, type FormErrors, type ProductFormState } from "../productForm";
import { toast } from "../toast";

export default function AdminProductEditorPage() {
  const { id } = useParams();
  const { t } = useAdminT();
  // Loaded once per product: the editor owns its draft, so later catalog changes don't reset it.
  const { data: product, loading } = useAsync(
    () => (id ? adminProductService.getAdminProduct(id) : Promise.resolve(null)),
    [id],
  );
  const { data: brands } = useAsync(() => adminProductService.listBrands(), []);

  if (id && (loading || !brands))
    return (
      <div className="flex justify-center py-24 text-taupe-500">
        <Loader2 className="size-6 animate-spin" aria-hidden />
      </div>
    );
  if (id && !product)
    return (
      <Card className="mx-auto mt-10 max-w-md px-8 py-12 text-center">
        <p className="text-[15px] text-cocoa-900">{t.editor.notFound}</p>
        <Link
          to="/admin/products"
          className="mt-5 inline-flex h-10 items-center rounded-full bg-cocoa-900 px-5 text-[13.5px] font-medium text-white"
        >
          {t.editor.back}
        </Link>
      </Card>
    );
  return <ProductEditor key={product?.id ?? "new"} product={product ?? null} brands={brands ?? []} />;
}

function ProductEditor({ product, brands }: { product: AdminProduct | null; brands: string[] }) {
  const { t, fmt, lang } = useAdminT();
  const e = t.editor;
  const navigate = useNavigate();
  const isNew = !product;

  const [baseline, setBaseline] = useState<ProductFormState>(() => toFormState(product));
  const [form, setForm] = useState<ProductFormState>(baseline);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!isNew);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(baseline), [form, baseline]);

  const update: UpdateForm = useCallback(
    (patch) => setForm((f) => ({ ...f, ...(typeof patch === "function" ? patch(f) : patch) })),
    [],
  );

  // After a failed save, re-validate as the admin fixes fields.
  useEffect(() => {
    if (submitted) setErrors(validate(form, e));
  }, [form, submitted, e]);

  /* Unsaved-changes guard: in-app navigation and tab close/reload. */
  const allowLeave = useRef(false);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirtyRef.current && !allowLeave.current && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (ev: BeforeUnloadEvent) => ev.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const brandOptions = useMemo(
    () => [...new Set([...brands, ...(product ? [product.brand] : [])])].sort((a, b) => a.localeCompare(b)),
    [brands, product],
  );

  const save = async () => {
    setSubmitted(true);
    const found = validate(form, e);
    setErrors(found);
    if (Object.keys(found).length) {
      toast(e.fixErrors, "error");
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    setSaving(true);
    try {
      const request = toRequest(form);
      const saved = isNew
        ? await adminProductService.createProduct(request)
        : await adminProductService.updateProduct(product.id, request);
      const name = saved.translations[lang].name || saved.translations.en.name;
      toast(fmt(isNew ? t.toast.created : t.toast.updated, { name }));
      if (isNew) {
        allowLeave.current = true;
        navigate(`/admin/products/${saved.id}/edit`, { replace: true });
        return;
      }
      const next = toFormState(saved);
      setBaseline(next);
      setForm(next);
      setSubmitted(false);
    } catch (err) {
      if (err instanceof ProductError && err.code === "slug_taken") {
        setErrors((x) => ({ ...x, slug: e.errSlugTaken }));
        toast(e.fixErrors, "error");
      } else {
        toast(t.toast.error, "error");
      }
    } finally {
      setSaving(false);
    }
  };

  const discard = () => {
    setForm(baseline);
    setErrors({});
    setSubmitted(false);
  };

  const title = isNew
    ? e.newTitle
    : product.translations[lang].name || product.translations.en.name;

  return (
    <form
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        void save();
      }}
      className="pb-4"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-taupe-600 hover:text-cocoa-900"
          >
            <ArrowLeft className="size-3.5 rtl:-scale-x-100" strokeWidth={2} />
            {e.back}
          </Link>
          <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-taupe-500">
            {isNew ? e.newTitle : e.editTitle}
          </p>
          <h1 className="mt-1 truncate text-[30px] font-medium leading-tight tracking-[-0.04em] text-cocoa-900">
            {title}
          </h1>
        </div>
        {!isNew && (
          <Link
            to={`/product/${product.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-cream-200 bg-white px-4 text-[13px] font-medium text-cocoa-900 transition-colors hover:border-cocoa-900"
          >
            <ExternalLink className="size-3.5" strokeWidth={1.75} />
            {t.products.view}
          </Link>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <div className="grid min-w-0 content-start gap-6">
          <ContentCard
            form={form}
            update={update}
            errors={errors}
            isNew={isNew}
            slugTouched={slugTouched}
            onSlugTouched={() => setSlugTouched(true)}
          />
          <MediaCard form={form} update={update} errors={errors} />
          <TaxonomyCard form={form} update={update} errors={errors} brands={brandOptions} />
        </div>
        <div className="grid min-w-0 content-start gap-6">
          <PricingCard form={form} update={update} errors={errors} />
          <InventoryCard form={form} update={update} errors={errors} />
          <MerchCard form={form} update={update} errors={errors} product={product} />
        </div>
      </div>

      {/* Save bar: sticky while there is something to save; always shown for new products. */}
      <div
        className={cn(
          "sticky bottom-4 z-30 mt-6 transition-[opacity,transform] duration-300",
          dirty || isNew ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
        )}
      >
        <div className="flex items-center gap-3 rounded-[22px] bg-cocoa-900 p-2 ps-5 text-white shadow-[0_24px_60px_-16px_rgb(44_26_25/0.6)]">
          <span className="flex min-w-0 flex-1 items-center gap-2 text-[13.5px] font-medium">
            <span className="size-2 shrink-0 rounded-full bg-honey" aria-hidden />
            <span className="truncate">{dirty ? e.unsaved : e.newTitle}</span>
          </span>
          <button
            type="button"
            onClick={isNew ? () => navigate("/admin/products") : discard}
            disabled={saving || (!isNew && !dirty)}
            className="h-10 rounded-full px-4 text-[13.5px] font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            {isNew ? t.common.cancel : e.discard}
          </button>
          <button
            type="submit"
            disabled={saving || (!isNew && !dirty)}
            className="flex h-10 items-center gap-2 rounded-full bg-white px-5 text-[13.5px] font-semibold text-cocoa-900 transition-colors hover:bg-cream-100 disabled:opacity-60"
          >
            {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {saving ? e.saving : isNew ? e.create : e.save}
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={blocker.state === "blocked"}
        title={e.leaveTitle}
        body={e.leaveBody}
        confirmLabel={e.leaveConfirm}
        cancelLabel={e.stay}
        onConfirm={() => blocker.proceed?.()}
        onCancel={() => blocker.reset?.()}
      />
    </form>
  );
}
