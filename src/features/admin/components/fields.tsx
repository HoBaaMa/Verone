import { useId, useRef, useState, type ReactNode } from "react";
import { useAdminT } from "../i18n";
import { ChevronDown, ChevronUp, ImageIcon, Upload, X } from "lucide-react";
import type { Localized } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { imageFileToDataUrl, isImageUrl } from "../productForm";
import { Field, inputClass, textareaClass } from "./form";

/** Natural size of an image URL (for banners that reserve their aspect ratio). */
export function measureImage(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 2400, height: 800 });
    img.src = url;
  });
}

/** EN + AR inputs side by side (stacked on phones), each in its own direction. */
export function LocalizedInput({
  label,
  value,
  onChange,
  multiline,
  hint,
  error,
  placeholder,
}: {
  label: string;
  value: Localized;
  onChange: (value: Localized) => void;
  multiline?: boolean;
  hint?: string;
  error?: Partial<Localized>;
  placeholder?: Partial<Localized>;
}) {
  const uid = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-medium text-cocoa-900">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {(["en", "ar"] as const).map((lang) => {
          const id = `${uid}-${lang}`;
          const common = {
            id,
            lang,
            dir: lang === "ar" ? ("rtl" as const) : ("ltr" as const),
            value: value[lang],
            placeholder: placeholder?.[lang],
            "aria-label": `${label} (${lang === "en" ? "English" : "العربية"})`,
            "aria-invalid": !!error?.[lang],
          };
          return (
            <div key={lang} className="relative">
              <span className="pointer-events-none absolute end-2.5 top-2.5 rounded bg-cream-100 px-1.5 text-[10px] font-semibold uppercase text-taupe-500">
                {lang}
              </span>
              {multiline ? (
                <textarea
                  {...common}
                  rows={3}
                  onChange={(e) => onChange({ ...value, [lang]: e.target.value })}
                  className={cn(textareaClass(error?.[lang]), "min-h-[96px] pe-10")}
                />
              ) : (
                <input
                  {...common}
                  onChange={(e) => onChange({ ...value, [lang]: e.target.value })}
                  className={cn(inputClass(error?.[lang]), "pe-10")}
                />
              )}
              {error?.[lang] && <p className="mt-1 text-[12px] text-[#c43b40]">{error[lang]}</p>}
            </div>
          );
        })}
      </div>
      {hint && <p className="mt-1.5 text-[12px] text-taupe-500">{hint}</p>}
    </fieldset>
  );
}

/** Image by URL or upload (compressed to WebP), with a cream preview. */
export function ImageField({
  label,
  value,
  onChange,
  hint,
  error,
  labels,
  aspect = "aspect-[3/1]",
  maxSide = 1600,
  fit = "cover",
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  hint?: string;
  error?: string;
  labels: { url: string; upload: string; uploading: string; clear: string; invalid: string };
  aspect?: string;
  maxSide?: number;
  fit?: "cover" | "contain";
}) {
  const uid = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [urlError, setUrlError] = useState<string>();

  const onFile = async (file?: File) => {
    if (!file?.type.startsWith("image/")) return;
    setBusy(true);
    try {
      onChange(await imageFileToDataUrl(file, maxSide));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <Field label={label} hint={hint} error={error}>
      <div className={cn("relative overflow-hidden rounded-xl border bg-cream-100", aspect, error ? "border-sale" : "border-cream-200")}>
        {value ? (
          <>
            <img src={value} alt="" className={cn("size-full", fit === "cover" ? "object-cover" : "object-contain p-4 mix-blend-multiply")} />
            <button
              type="button"
              onClick={() => onChange("")}
              aria-label={labels.clear}
              className="absolute end-2 top-2 flex size-8 items-center justify-center rounded-full bg-white/90 text-cocoa-900 shadow-sm hover:bg-white"
            >
              <X className="size-4" />
            </button>
          </>
        ) : (
          <div className="grid size-full place-items-center text-taupe-500">
            <ImageIcon className="size-6" strokeWidth={1.5} />
          </div>
        )}
      </div>
      <div className="flex gap-2">
        <input
          id={`${uid}-url`}
          dir="ltr"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setUrlError(undefined);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (isImageUrl(draft.trim()) || draft.trim().startsWith("/")) {
                onChange(draft.trim());
                setDraft("");
              } else setUrlError(labels.invalid);
            }
          }}
          onBlur={() => {
            if (!draft.trim()) return;
            if (isImageUrl(draft.trim()) || draft.trim().startsWith("/")) {
              onChange(draft.trim());
              setDraft("");
            } else setUrlError(labels.invalid);
          }}
          placeholder="https://…"
          aria-label={labels.url}
          className={cn(inputClass(urlError), "h-10 min-w-0 flex-1 text-[13px] rtl:placeholder-shown:[direction:rtl]")}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-cream-100 px-3.5 text-[13px] font-medium text-cocoa-900 hover:bg-cream-200 disabled:opacity-60"
        >
          <Upload className="size-3.5" strokeWidth={1.75} />
          {busy ? labels.uploading : labels.upload}
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
      </div>
      {urlError && <p className="text-[12px] text-[#c43b40]">{urlError}</p>}
    </Field>
  );
}

/** Small up/down reorder control. */
export function ReorderButtons({
  index,
  count,
  onMove,
  labels,
}: {
  index: number;
  count: number;
  onMove: (from: number, to: number) => void;
  labels: { up: string; down: string };
}) {
  const btn =
    "flex size-8 items-center justify-center rounded-full text-taupe-600 transition-colors hover:bg-cream-100 hover:text-cocoa-900 disabled:opacity-30";
  return (
    <span className="flex">
      <button type="button" className={btn} disabled={index === 0} onClick={() => onMove(index, index - 1)} aria-label={labels.up} title={labels.up}>
        <ChevronUp className="size-4" strokeWidth={2} />
      </button>
      <button type="button" className={btn} disabled={index === count - 1} onClick={() => onMove(index, index + 1)} aria-label={labels.down} title={labels.down}>
        <ChevronDown className="size-4" strokeWidth={2} />
      </button>
    </span>
  );
}

export const moveItem = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

/** Round icon-only button with a tooltip label. */
export function IconButton({
  label,
  onClick,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "flex size-8 items-center justify-center rounded-full text-taupe-600 transition-colors hover:bg-cream-100 hover:text-cocoa-900",
        danger && "hover:bg-sale/10 hover:text-[#b8343a]",
      )}
    >
      {children}
    </button>
  );
}

/** Compact on/off switch for list rows. */
export function MiniSwitch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", checked ? "bg-cocoa-900" : "bg-cream-200")}
    >
      <span className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-[inset-inline-start]", checked ? "start-[18px]" : "start-0.5")} />
    </button>
  );
}

/** Cancel + submit row for slide-over forms. */
export function FormActions({ saving, saveLabel, onCancel }: { saving?: boolean; saveLabel: string; onCancel: () => void }) {
  const { t } = useAdminT();
  return (
    <div className="flex justify-end gap-2 pt-1">
      <button type="button" onClick={onCancel} className="h-11 rounded-full px-5 text-[13.5px] font-medium text-cocoa-900 hover:bg-cream-100">
        {t.common.cancel}
      </button>
      <button type="submit" disabled={saving} className="h-11 rounded-full bg-cocoa-900 px-5 text-[13.5px] font-semibold text-white hover:bg-cocoa-700 disabled:opacity-60">
        {saving ? t.editor.saving : saveLabel}
      </button>
    </div>
  );
}
