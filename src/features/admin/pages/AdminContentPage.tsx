import { useState } from "react";
import { useSearchParams } from "react-router";
import { Pencil, Plus, Trash2, Type } from "lucide-react";
import type { Concern, ConcernTileRecord, HeroBannerImage, HeroSlideRecord, TickerMessage } from "@/types";
import type { Localized } from "@/i18n/config";
import { adminContentService } from "@/services";
import { useContentStore } from "@/store/contentStore";
import { cn } from "@/lib/cn";
import { Card, Segmented } from "../components/ui";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { SlideOver } from "../components/SlideOver";
import { Field, inputClass, SelectInput, Switch } from "../components/form";
import {
  FormActions,
  IconButton,
  ImageField,
  LocalizedInput,
  measureImage,
  MiniSwitch,
  moveItem,
  ReorderButtons,
} from "../components/fields";
import { useAdminT } from "../i18n";
import { taxonomyOptions } from "../productForm";
import { toast } from "../toast";

type Tab = "hero" | "tiles" | "ticker";
const blank = (): Localized => ({ en: "", ar: "" });
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}`;

export default function AdminContentPage() {
  const { t } = useAdminT();
  const c = t.content;
  const [params, setParams] = useSearchParams();
  const tab = (["hero", "tiles", "ticker"].includes(params.get("tab") ?? "") ? params.get("tab") : "hero") as Tab;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-medium leading-tight tracking-[-0.04em] text-cocoa-900">{c.title}</h1>
          <p className="mt-1 text-[14px] text-taupe-600">{c.lead}</p>
        </div>
        <Segmented<Tab>
          label={c.title}
          value={tab}
          onChange={(v) => setParams({ tab: v }, { replace: true })}
          options={[
            { value: "hero", label: c.tabHero },
            { value: "tiles", label: c.tabTiles },
            { value: "ticker", label: c.tabTicker },
          ]}
        />
      </div>
      {tab === "hero" && <HeroTab />}
      {tab === "tiles" && <TilesTab />}
      {tab === "ticker" && <TickerTab key="ticker" />}
    </div>
  );
}

const useImageLabels = () => {
  const { t } = useAdminT();
  return {
    url: t.content.imageUrl,
    upload: t.content.upload,
    uploading: t.content.uploading,
    clear: t.content.clear,
    invalid: t.editor.errImageUrl,
  };
};

/* ---------------- Hero slides ---------------- */

function HeroTab() {
  const { t, lang, fmt } = useAdminT();
  const c = t.content;
  const slides = useContentStore((s) => s.hero);
  const [editing, setEditing] = useState<HeroSlideRecord | "new" | null>(null);
  const [deleting, setDeleting] = useState<HeroSlideRecord | null>(null);
  const save = (next: HeroSlideRecord[], message = t.toast.saved) =>
    adminContentService.saveHeroSlides(next).then(() => toast(message));

  return (
    <>
      <div className="flex justify-end">
        <AddButton label={c.addSlide} onClick={() => setEditing("new")} />
      </div>
      <ul className="grid gap-3">
        {slides.map((slide, i) => (
          <li key={slide.id}>
            <Card className={cn("flex flex-col gap-4 p-3 sm:flex-row sm:items-center", !slide.active && "opacity-65")}>
              <div className="relative aspect-[3/1] w-full shrink-0 overflow-hidden rounded-xl bg-cream-100 sm:w-[260px]">
                <img src={slide.image[lang]?.url || slide.image.en.url} alt="" className="size-full object-cover" />
                <span className="absolute start-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-cocoa-900">
                  {i + 1}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[13.5px] font-medium text-cocoa-900">
                  {slide.title?.[lang] || slide.alt[lang] || slide.alt.en}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-taupe-500">
                  <bdi dir="ltr" className="rounded-md bg-cream-100 px-1.5 py-0.5 font-medium text-cocoa-700">
                    {slide.href}
                  </bdi>
                  <span className="inline-flex items-center gap-1">
                    <Type className="size-3" aria-hidden />
                    {slide.title?.en || slide.title?.ar ? c.overlay : c.noOverlay}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-1 sm:ps-2">
                <label className="me-2 flex items-center gap-2 text-[12.5px] font-medium text-taupe-600">
                  <MiniSwitch
                    checked={slide.active}
                    label={fmt(c.slideTitle, { n: i + 1 })}
                    onChange={(active) => void save(slides.map((s) => (s.id === slide.id ? { ...s, active } : s)))}
                  />
                  {slide.active ? c.active : c.hidden}
                </label>
                <ReorderButtons
                  index={i}
                  count={slides.length}
                  labels={{ up: c.moveUp, down: c.moveDown }}
                  onMove={(from, to) => void save(moveItem(slides, from, to))}
                />
                <IconButton label={c.edit} onClick={() => setEditing(slide)}>
                  <Pencil className="size-3.5" strokeWidth={1.75} />
                </IconButton>
                <IconButton label={c.delete} danger onClick={() => setDeleting(slide)}>
                  <Trash2 className="size-3.5" strokeWidth={1.75} />
                </IconButton>
              </div>
            </Card>
          </li>
        ))}
      </ul>
      {slides.length === 0 && <Empty />}

      <SlideOver
        open={editing !== null}
        onClose={() => setEditing(null)}
        closeLabel={t.drawer.close}
        title={editing === "new" ? c.newSlide : c.editSlide}
        width="sm:w-[640px]"
      >
        <SlideForm
          key={editing === "new" ? "new" : editing?.id}
          slide={editing === "new" ? null : editing}
          onSave={(slide) => {
            const exists = slides.some((s) => s.id === slide.id);
            void save(exists ? slides.map((s) => (s.id === slide.id ? slide : s)) : [...slides, slide]);
            setEditing(null);
          }}
          onCancel={() => setEditing(null)}
        />
      </SlideOver>
      <ConfirmDialog
        open={!!deleting}
        title={c.deleteSlideTitle}
        body={c.deleteBody}
        confirmLabel={c.delete}
        onConfirm={() => {
          void save(slides.filter((s) => s.id !== deleting?.id));
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}

function SlideForm({
  slide,
  onSave,
  onCancel,
}: {
  slide: HeroSlideRecord | null;
  onSave: (slide: HeroSlideRecord) => void;
  onCancel: () => void;
}) {
  const { t } = useAdminT();
  const c = t.content;
  const labels = useImageLabels();
  const [href, setHref] = useState(slide?.href ?? "/shop");
  const [alt, setAlt] = useState<Localized>(slide?.alt ?? blank());
  const [title, setTitle] = useState<Localized>(slide?.title ?? blank());
  const [subtitle, setSubtitle] = useState<Localized>(slide?.subtitle ?? blank());
  const [cta, setCta] = useState<Localized>(slide?.ctaLabel ?? blank());
  const [imageEn, setImageEn] = useState(slide?.image.en.url ?? "");
  const [imageAr, setImageAr] = useState(slide && slide.image.ar.url !== slide.image.en.url ? slide.image.ar.url : "");
  const [mobile, setMobile] = useState(slide?.mobileImage?.en?.url ?? "");
  const [active, setActive] = useState(slide?.active ?? true);
  const [errors, setErrors] = useState<{ href?: string; alt?: Partial<Localized>; image?: string }>({});
  const [saving, setSaving] = useState(false);

  const image = async (url: string, previous?: HeroBannerImage): Promise<HeroBannerImage> =>
    previous?.url === url ? previous : { url, ...(await measureImage(url)) };

  const submit = async () => {
    const e: typeof errors = {};
    if (!href.trim()) e.href = c.errRequired;
    if (!alt.en.trim() || !alt.ar.trim())
      e.alt = { en: alt.en.trim() ? undefined : c.errRequired, ar: alt.ar.trim() ? undefined : c.errRequired };
    if (!imageEn) e.image = c.errImage;
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    const en = await image(imageEn, slide?.image.en);
    const ar = imageAr ? await image(imageAr, slide?.image.ar) : en;
    const mobileEn = mobile ? await image(mobile, slide?.mobileImage?.en) : undefined;
    const trimmed = (v: Localized) => (v.en.trim() || v.ar.trim() ? { en: v.en.trim(), ar: v.ar.trim() } : undefined);
    onSave({
      id: slide?.id ?? newId("hero"),
      active,
      href: href.trim(),
      alt: { en: alt.en.trim(), ar: alt.ar.trim() },
      image: { en, ar },
      mobileImage: mobileEn ? { en: mobileEn, ar: undefined } : undefined,
      title: trimmed(title),
      subtitle: trimmed(subtitle),
      ctaLabel: trimmed(cta),
    });
    setSaving(false);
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
      <ImageField label={c.desktopImage} value={imageEn} onChange={setImageEn} error={errors.image} maxSide={2400} labels={labels} />
      <ImageField label={c.desktopImageAr} hint={c.sameAsEnglish} value={imageAr} onChange={setImageAr} maxSide={2400} labels={labels} />
      <ImageField label={c.mobileImage} value={mobile} onChange={setMobile} aspect="aspect-[4/5] max-w-[220px]" maxSide={1200} labels={labels} />
      <Field id="slide-href" label={c.link} hint={c.linkHint} error={errors.href}>
        <input id="slide-href" dir="ltr" value={href} onChange={(ev) => setHref(ev.target.value)} className={inputClass(errors.href)} />
      </Field>
      <LocalizedInput label={c.altText} hint={c.altHint} value={alt} onChange={setAlt} multiline error={errors.alt} />
      <div className="grid gap-4 rounded-2xl border border-cream-200 p-4">
        <p className="text-[12.5px] text-taupe-500">{c.overlayHint}</p>
        <LocalizedInput label={c.overlayTitle} value={title} onChange={setTitle} />
        <LocalizedInput label={c.overlaySubtitle} value={subtitle} onChange={setSubtitle} />
        <LocalizedInput label={c.ctaLabel} value={cta} onChange={setCta} />
      </div>
      <Switch checked={active} onChange={setActive} label={c.active} />
      <FormActions saving={saving} saveLabel={c.saveSlide} onCancel={onCancel} />
    </form>
  );
}

/* ---------------- Concern tiles ---------------- */

function TilesTab() {
  const { t, lang, fmt } = useAdminT();
  const c = t.content;
  const tiles = useContentStore((s) => s.tiles);
  const [editing, setEditing] = useState<ConcernTileRecord | "new" | null>(null);
  const [deleting, setDeleting] = useState<ConcernTileRecord | null>(null);
  const save = (next: ConcernTileRecord[], message = t.toast.saved) =>
    adminContentService.saveConcernTiles(next).then(() => toast(message));

  return (
    <>
      <div className="flex justify-end">
        <AddButton label={c.addTile} onClick={() => setEditing("new")} />
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {tiles.map((tile, i) => (
          <li key={tile.id}>
            <Card className="overflow-hidden">
              <div className="relative aspect-[4/5] bg-cream-100">
                <img src={tile.image} alt="" className="size-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-cocoa-900/70 to-transparent p-4 pt-10 text-[17px] font-semibold text-white">
                  {tile.label[lang] || tile.label.en}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 p-2.5">
                <bdi dir="ltr" className="min-w-0 truncate ps-1.5 text-[12px] text-taupe-500">
                  {tile.href}
                </bdi>
                <span className="flex shrink-0 items-center">
                  <ReorderButtons
                    index={i}
                    count={tiles.length}
                    labels={{ up: c.moveUp, down: c.moveDown }}
                    onMove={(from, to) => void save(moveItem(tiles, from, to))}
                  />
                  <IconButton label={c.edit} onClick={() => setEditing(tile)}>
                    <Pencil className="size-3.5" strokeWidth={1.75} />
                  </IconButton>
                  <IconButton label={c.delete} danger onClick={() => setDeleting(tile)}>
                    <Trash2 className="size-3.5" strokeWidth={1.75} />
                  </IconButton>
                </span>
              </div>
            </Card>
          </li>
        ))}
      </ul>
      {tiles.length === 0 && <Empty />}

      <SlideOver
        open={editing !== null}
        onClose={() => setEditing(null)}
        closeLabel={t.drawer.close}
        title={editing === "new" ? c.newTile : c.editTile}
      >
        <TileForm
          key={editing === "new" ? "new" : editing?.id}
          tile={editing === "new" ? null : editing}
          onSave={(tile) => {
            const exists = tiles.some((x) => x.id === tile.id);
            void save(exists ? tiles.map((x) => (x.id === tile.id ? tile : x)) : [...tiles, tile]);
            setEditing(null);
          }}
          onCancel={() => setEditing(null)}
        />
      </SlideOver>
      <ConfirmDialog
        open={!!deleting}
        title={c.deleteTileTitle}
        body={c.deleteBody}
        confirmLabel={c.delete}
        onConfirm={() => {
          void save(tiles.filter((x) => x.id !== deleting?.id), fmt(t.toast.deleted, { name: deleting?.label[lang] ?? "" }));
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}

const CONCERN_PREFIX = "/shop?concern=";

function TileForm({
  tile,
  onSave,
  onCancel,
}: {
  tile: ConcernTileRecord | null;
  onSave: (tile: ConcernTileRecord) => void;
  onCancel: () => void;
}) {
  const { t, lang } = useAdminT();
  const c = t.content;
  const labels = useImageLabels();
  const [label, setLabel] = useState<Localized>(tile?.label ?? blank());
  const [href, setHref] = useState(tile?.href ?? `${CONCERN_PREFIX}acne`);
  const [image, setImage] = useState(tile?.image ?? "");
  const [alt, setAlt] = useState<Localized>(tile?.alt ?? blank());
  const [errors, setErrors] = useState<{ label?: Partial<Localized>; image?: string; href?: string }>({});
  const concern = href.startsWith(CONCERN_PREFIX) ? href.slice(CONCERN_PREFIX.length) : "";

  const submit = () => {
    const e: typeof errors = {};
    if (!label.en.trim() || !label.ar.trim())
      e.label = { en: label.en.trim() ? undefined : c.errRequired, ar: label.ar.trim() ? undefined : c.errRequired };
    if (!image) e.image = c.errImage;
    if (!href.trim()) e.href = c.errRequired;
    setErrors(e);
    if (Object.keys(e).length) return;
    onSave({
      id: tile?.id ?? newId("tile"),
      label: { en: label.en.trim(), ar: label.ar.trim() },
      href: href.trim(),
      image,
      alt: { en: alt.en.trim() || label.en.trim(), ar: alt.ar.trim() || label.ar.trim() },
    });
  };

  return (
    <form
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        submit();
      }}
      className="grid gap-5"
    >
      <LocalizedInput label={c.label} value={label} onChange={setLabel} error={errors.label} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="tile-concern" label={c.concernShortcut}>
          <SelectInput id="tile-concern" value={concern} onChange={(v) => v && setHref(`${CONCERN_PREFIX}${v}`)}>
            <option value="">{c.customLink}</option>
            {taxonomyOptions<Concern>("concerns", lang).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field id="tile-href" label={c.target} error={errors.href}>
          <input id="tile-href" dir="ltr" value={href} onChange={(ev) => setHref(ev.target.value)} className={inputClass(errors.href)} />
        </Field>
      </div>
      <ImageField label={c.tileImage} value={image} onChange={setImage} error={errors.image} aspect="aspect-[4/5] max-w-[240px]" maxSide={1000} labels={labels} />
      <LocalizedInput label={c.altText} hint={c.altHint} value={alt} onChange={setAlt} />
      <FormActions saveLabel={c.saveTile} onCancel={onCancel} />
    </form>
  );
}

/* ---------------- Deals ticker ---------------- */

function TickerTab() {
  const { t, fmt } = useAdminT();
  const c = t.content;
  const saved = useContentStore((s) => s.ticker);
  const [messages, setMessages] = useState<TickerMessage[]>(saved);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(messages) !== JSON.stringify(saved);
  const invalid = messages.some((m) => !m.text.en.trim() || !m.text.ar.trim());

  const save = async () => {
    setSubmitted(true);
    if (invalid) return;
    setSaving(true);
    const clean = messages.map((m) => ({ ...m, text: { en: m.text.en.trim(), ar: m.text.ar.trim() } }));
    await adminContentService.saveTicker(clean);
    setMessages(clean);
    setSaving(false);
    setSubmitted(false);
    toast(t.toast.saved);
  };

  return (
    <Card className="p-5 sm:p-6">
      <p className="text-[13px] text-taupe-600">{c.tickerHint}</p>
      {/* Live preview strip. */}
      <div dir="ltr" className="mt-4 overflow-hidden rounded-xl bg-cocoa-900 py-3 text-[15px] font-semibold text-cream-50">
        <p className="truncate px-4">{messages.map((m) => m.text.en).filter(Boolean).join("  ✦  ") || "—"}</p>
      </div>
      <ul className="mt-5 grid gap-3">
        {messages.map((m, i) => (
          <li key={m.id} className="flex flex-col gap-2 rounded-2xl border border-cream-200 p-3 sm:flex-row sm:items-start">
            <span className="hidden size-8 shrink-0 items-center justify-center rounded-full bg-cream-100 text-[12px] font-semibold tabular-nums text-cocoa-700 sm:flex">
              {i + 1}
            </span>
            <div className="grid flex-1 gap-2 sm:grid-cols-2">
              {(["en", "ar"] as const).map((l) => {
                const error = submitted && !m.text[l].trim();
                return (
                  <input
                    key={l}
                    lang={l}
                    dir={l === "ar" ? "rtl" : "ltr"}
                    value={m.text[l]}
                    aria-label={`${l === "en" ? c.messageEn : c.messageAr} ${i + 1}`}
                    placeholder={l === "en" ? c.messageEn : c.messageAr}
                    aria-invalid={error}
                    onChange={(ev) =>
                      setMessages((list) => list.map((x) => (x.id === m.id ? { ...x, text: { ...x.text, [l]: ev.target.value } } : x)))
                    }
                    className={inputClass(error ? c.errRequired : undefined)}
                  />
                );
              })}
            </div>
            <span className="flex shrink-0 items-center self-end sm:self-center">
              <ReorderButtons index={i} count={messages.length} labels={{ up: c.moveUp, down: c.moveDown }} onMove={(f, to) => setMessages((l) => moveItem(l, f, to))} />
              <IconButton label={c.delete} danger onClick={() => setMessages((l) => l.filter((x) => x.id !== m.id))}>
                <Trash2 className="size-3.5" strokeWidth={1.75} />
              </IconButton>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <AddButton
          label={c.addMessage}
          variant="ghost"
          onClick={() => setMessages((l) => [...l, { id: newId("t"), text: blank() }])}
        />
        <div className="flex gap-2">
          {dirty && (
            <button type="button" onClick={() => setMessages(saved)} className="h-10 rounded-full px-4 text-[13.5px] font-medium text-cocoa-900 hover:bg-cream-100">
              {t.editor.discard}
            </button>
          )}
          <button
            type="button"
            disabled={!dirty || saving}
            onClick={() => void save()}
            className="h-10 rounded-full bg-cocoa-900 px-5 text-[13.5px] font-semibold text-white hover:bg-cocoa-700 disabled:opacity-50"
          >
            {saving ? t.editor.saving : c.saveTicker}
          </button>
        </div>
      </div>
    </Card>
  );
}

/* ---------------- Bits ---------------- */

function AddButton({ label, onClick, variant = "primary" }: { label: string; onClick: () => void; variant?: "primary" | "ghost" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-10 items-center gap-1.5 rounded-full ps-3.5 pe-4.5 text-[13.5px] font-medium transition-colors",
        variant === "primary"
          ? "bg-cocoa-900 text-white shadow-[0_8px_20px_-10px_rgb(44_26_25/0.6)] hover:bg-cocoa-700"
          : "border border-cream-200 text-cocoa-900 hover:bg-cream-100",
      )}
    >
      <Plus className="size-4" strokeWidth={2} />
      {label}
    </button>
  );
}

function Empty() {
  const { t } = useAdminT();
  return <Card className="px-6 py-14 text-center text-[14px] text-taupe-600">{t.content.empty}</Card>;
}

