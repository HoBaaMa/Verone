import { useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Link2, Star, Trash2, Upload } from "lucide-react";
import { cn } from "@/lib/cn";
import { useAdminT } from "../../i18n";
import { imageFileToDataUrl, isImageUrl } from "../../productForm";
import { inputClass, SectionCard } from "../form";
import type { SectionProps } from "./types";

/** Image gallery: add by URL or upload, reorder, set primary, bilingual alt text. */
export function MediaCard({ form, update, errors }: SectionProps) {
  const { t } = useAdminT();
  const e = t.editor;
  const uid = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [urlError, setUrlError] = useState<string>();
  const [uploading, setUploading] = useState(false);
  const images = form.images;

  const setImages = (next: typeof images) => update({ images: next });
  const move = (from: number, to: number) => {
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setImages(next);
  };
  const defaultAlt = () => ({
    en: form.translations.en.name,
    ar: form.translations.ar.name,
  });

  const addUrl = () => {
    if (!isImageUrl(url.trim())) {
      setUrlError(e.errImageUrl);
      return;
    }
    setImages([...images, { url: url.trim(), alt: defaultAlt() }]);
    setUrl("");
    setUrlError(undefined);
  };

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const added = await Promise.all(
        [...files].filter((f) => f.type.startsWith("image/")).map((f) => imageFileToDataUrl(f)),
      );
      setImages([...images, ...added.map((src) => ({ url: src, alt: defaultAlt() }))]);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const iconBtn =
    "flex size-8 items-center justify-center rounded-full bg-white/90 text-cocoa-900 shadow-sm backdrop-blur transition-colors hover:bg-white disabled:opacity-35";

  return (
    <SectionCard title={e.media} lead={e.mediaLead}>
      {images.length === 0 ? (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed bg-cream-50 px-6 py-10 text-center transition-colors hover:bg-cream-100",
            errors.images ? "border-sale" : "border-sand-300",
          )}
        >
          <span className="flex size-11 items-center justify-center rounded-full bg-white text-cocoa-700 shadow-sm">
            <ImagePlus className="size-5" strokeWidth={1.75} />
          </span>
          <span className="text-[13px] text-taupe-600">{e.noImages}</span>
        </button>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {images.map((img, i) => (
            <li key={`${i}-${img.url.slice(-24)}`} className="rounded-2xl border border-cream-200 bg-white p-2.5">
              <div className="relative aspect-square overflow-hidden rounded-xl bg-cream-100">
                <img src={img.url} alt="" className="size-full object-cover" />
                {i === 0 && (
                  <span className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-full bg-cocoa-900 px-2 py-0.5 text-[11px] font-medium text-white">
                    <Star className="size-2.5 fill-current" aria-hidden />
                    {e.primary}
                  </span>
                )}
                <div className="absolute end-2 top-2 flex gap-1">
                  <button type="button" disabled={i === 0} onClick={() => move(i, i - 1)} className={iconBtn} aria-label={e.moveUp} title={e.moveUp}>
                    <ArrowUp className="size-3.5" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    disabled={i === images.length - 1}
                    onClick={() => move(i, i + 1)}
                    className={iconBtn}
                    aria-label={e.moveDown}
                    title={e.moveDown}
                  >
                    <ArrowDown className="size-3.5" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImages(images.filter((_, j) => j !== i))}
                    className={cn(iconBtn, "hover:text-[#b8343a]")}
                    aria-label={e.removeImage}
                    title={e.removeImage}
                  >
                    <Trash2 className="size-3.5" strokeWidth={2} />
                  </button>
                </div>
                {i > 0 && (
                  <button
                    type="button"
                    onClick={() => move(i, 0)}
                    className="absolute bottom-2 start-2 rounded-full bg-white/90 px-2.5 py-1 text-[11.5px] font-medium text-cocoa-900 shadow-sm backdrop-blur transition-colors hover:bg-white"
                  >
                    {e.makePrimary}
                  </button>
                )}
              </div>
              <div className="mt-2.5 grid gap-2">
                {(["en", "ar"] as const).map((lang) => (
                  <label key={lang} className="block">
                    <span className="mb-1 block text-[11.5px] font-medium text-taupe-500">
                      {lang === "en" ? e.altEn : e.altAr}
                    </span>
                    <input
                      lang={lang}
                      dir={lang === "ar" ? "rtl" : "ltr"}
                      value={img.alt[lang]}
                      onChange={(ev) =>
                        setImages(
                          images.map((x, j) =>
                            j === i ? { ...x, alt: { ...x.alt, [lang]: ev.target.value } } : x,
                          ),
                        )
                      }
                      className={cn(inputClass(), "h-9 text-[13px]")}
                    />
                  </label>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      {errors.images && <p className="mt-2 text-[12px] text-[#c43b40]">{errors.images}</p>}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Link2 className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-taupe-500" strokeWidth={1.75} />
              <input
                id={`${uid}-url`}
                dir="ltr"
                type="url"
                value={url}
                onChange={(ev) => {
                  setUrl(ev.target.value);
                  setUrlError(undefined);
                }}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter") {
                    ev.preventDefault();
                    addUrl();
                  }
                }}
                placeholder={e.imageUrlPlaceholder}
                aria-label={e.imageUrl}
                className={cn(inputClass(urlError), "ps-10 rtl:placeholder-shown:[direction:rtl]")}
              />
            </div>
            <button
              type="button"
              onClick={addUrl}
              disabled={!url.trim()}
              className="h-11 shrink-0 rounded-full border border-cream-200 px-4 text-[13px] font-medium text-cocoa-900 transition-colors hover:bg-cream-100 disabled:opacity-50"
            >
              {e.addUrl}
            </button>
          </div>
          {urlError && <p className="text-[12px] text-[#c43b40]">{urlError}</p>}
        </div>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-cream-100 px-4 text-[13px] font-medium text-cocoa-900 transition-colors hover:bg-cream-200 disabled:opacity-60"
        >
          <Upload className="size-4" strokeWidth={1.75} />
          {uploading ? e.uploading : e.upload}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(ev) => void onFiles(ev.target.files)}
        />
      </div>
    </SectionCard>
  );
}
