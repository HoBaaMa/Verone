import { useMemo, useState } from "react";
import { ExternalLink, Pencil } from "lucide-react";
import type { CollectionId, LandingContent } from "@/types";
import type { Localized } from "@/i18n/config";
import { adminContentService } from "@/services";
import { inCollection } from "@/config/collections";
import { categories } from "@/data/mock/categories";
import { Link } from "@/i18n/navigation";
import { landingKey, useContentStore } from "@/store/contentStore";
import { toProduct, useCatalogRecords } from "@/store/catalogStore";
import { Card } from "../components/ui";
import { SlideOver } from "../components/SlideOver";
import { FormActions, ImageField, LocalizedInput } from "../components/fields";
import { useAdminT } from "../i18n";
import { COLLECTION_IDS } from "../productForm";
import { toast } from "../toast";

interface Entry {
  key: string;
  content: LandingContent;
  count: number;
  /** Admin products list filtered to this entry, when the list supports it. */
  adminHref?: string;
  storeHref: string;
}

export default function AdminCollectionsPage() {
  const { t, lang } = useAdminT();
  const c = t.collections;
  const landings = useContentStore((s) => s.landings);
  const records = useCatalogRecords();
  const [editing, setEditing] = useState<Entry | null>(null);

  const { collections, cats } = useMemo(() => {
    const products = records.map((r) => toProduct(r));
    const collections: Entry[] = COLLECTION_IDS.map((id: CollectionId) => ({
      key: landingKey("collection", id),
      content: landings[landingKey("collection", id)],
      count: products.filter((p) => inCollection(p, id)).length,
      adminHref: `/admin/products?collection=${id}`,
      storeHref: `/shop?collection=${id}`,
    }));
    const cats: Entry[] = categories.map((cat) => ({
      key: landingKey("category", cat.slug),
      content: landings[landingKey("category", cat.slug)],
      count: products.filter((p) => p.categorySlug === cat.slug).length,
      storeHref: `/shop/${cat.slug}`,
    }));
    return { collections, cats };
  }, [landings, records]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[32px] font-medium leading-tight tracking-[-0.04em] text-cocoa-900">{c.title}</h1>
        <p className="mt-1 text-[14px] text-taupe-600">{c.lead}</p>
      </div>
      <Group title={c.collections} entries={collections} onEdit={setEditing} large />
      <Group title={c.categories} entries={cats} onEdit={setEditing} />
      <SlideOver
        open={!!editing}
        onClose={() => setEditing(null)}
        closeLabel={t.drawer.close}
        title={editing ? c.editTitle.replace("{name}", editing.content.label[lang]) : ""}
        width="sm:w-[620px]"
      >
        {editing && <LandingForm key={editing.key} entry={editing} onDone={() => setEditing(null)} />}
      </SlideOver>
    </div>
  );
}

function Group({
  title,
  entries,
  onEdit,
  large,
}: {
  title: string;
  entries: Entry[];
  onEdit: (e: Entry) => void;
  large?: boolean;
}) {
  const { t, lang, fmt } = useAdminT();
  const c = t.collections;
  return (
    <section>
      <h2 className="mb-3 text-[15px] font-semibold tracking-[-0.01em] text-cocoa-900">{title}</h2>
      <ul className={large ? "grid gap-4 md:grid-cols-3" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
        {entries.map((e) => (
          <li key={e.key}>
            <Card as="article" className="flex h-full flex-col overflow-hidden">
              <div className={large ? "relative aspect-[16/9] bg-cream-100" : "relative aspect-[5/2] bg-cream-100"}>
                <img src={e.content.heroImage} alt="" className="size-full object-cover" />
                <span className="absolute end-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11.5px] font-semibold tabular-nums text-cocoa-900">
                  {fmt(c.skus, { n: e.count })}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-taupe-500">
                  {e.content.label[lang]}
                </p>
                <h3 className="mt-1 text-[16px] font-semibold tracking-tight text-cocoa-900">{e.content.headline[lang]}</h3>
                <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-taupe-600">{e.content.description[lang]}</p>
                <div className="mt-auto flex flex-wrap items-center gap-1 pt-4">
                  <button
                    type="button"
                    onClick={() => onEdit(e)}
                    className="flex h-9 items-center gap-1.5 rounded-full bg-cocoa-900 px-3.5 text-[13px] font-medium text-white hover:bg-cocoa-700"
                  >
                    <Pencil className="size-3.5" strokeWidth={1.75} />
                    {c.edit}
                  </button>
                  {e.adminHref && (
                    <Link to={e.adminHref} className="flex h-9 items-center rounded-full px-3 text-[13px] font-medium text-cocoa-900 hover:bg-cream-100">
                      {c.viewProducts}
                    </Link>
                  )}
                  <Link
                    to={e.storeHref}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={c.viewStore}
                    title={c.viewStore}
                    className="ms-auto flex size-9 items-center justify-center rounded-full text-taupe-600 hover:bg-cream-100 hover:text-cocoa-900"
                  >
                    <ExternalLink className="size-3.5" strokeWidth={1.75} />
                  </Link>
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LandingForm({ entry, onDone }: { entry: Entry; onDone: () => void }) {
  const { t } = useAdminT();
  const c = t.collections;
  const [form, setForm] = useState<LandingContent>(entry.content);
  const [errors, setErrors] = useState<{ label?: Partial<Localized>; image?: string }>({});
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<LandingContent>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async () => {
    const e: typeof errors = {};
    if (!form.label.en.trim() || !form.label.ar.trim())
      e.label = { en: form.label.en.trim() ? undefined : t.content.errRequired, ar: form.label.ar.trim() ? undefined : t.content.errRequired };
    if (!form.heroImage) e.image = t.content.errImage;
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    await adminContentService.saveLanding(entry.key, form);
    setSaving(false);
    toast(t.toast.saved);
    onDone();
  };

  return (
    <form
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        void submit();
      }}
      className="grid gap-5"
    >
      <LocalizedInput label={c.label} value={form.label} onChange={(label) => set({ label })} error={errors.label} />
      <LocalizedInput label={c.headline} value={form.headline} onChange={(headline) => set({ headline })} />
      <LocalizedInput label={c.description} value={form.description} onChange={(description) => set({ description })} multiline />
      <ImageField
        label={c.heroImage}
        value={form.heroImage}
        onChange={(heroImage) => set({ heroImage })}
        error={errors.image}
        aspect="aspect-[16/7]"
        maxSide={2000}
        labels={{ url: t.content.imageUrl, upload: t.content.upload, uploading: t.content.uploading, clear: t.content.clear, invalid: t.editor.errImageUrl }}
      />
      <LocalizedInput label={c.heroAlt} value={form.heroAlt} onChange={(heroAlt) => set({ heroAlt })} />
      <FormActions saving={saving} saveLabel={c.save} onCancel={onDone} />
    </form>
  );
}
