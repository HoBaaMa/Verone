import { useId, useState } from "react";
import type { AdminProductCopy } from "@/types";
import type { Lang } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { useAdminT } from "../../i18n";
import { copyComplete, slugify } from "../../productForm";
import { ChipInput, Field, inputClass, SectionCard, textareaClass } from "../form";
import type { SectionProps } from "./types";

const TABS: Array<{ lang: Lang; label: string }> = [
  { lang: "en", label: "English" },
  { lang: "ar", label: "العربية" },
];

/**
 * Bilingual copy with EN | العربية tabs. On a new product the slug follows the
 * English name until it is edited by hand.
 */
export function ContentCard({
  form,
  update,
  errors,
  isNew,
  slugTouched,
  onSlugTouched,
}: SectionProps & { isNew: boolean; slugTouched: boolean; onSlugTouched: () => void }) {
  const { t } = useAdminT();
  const e = t.editor;
  const [tab, setTab] = useState<Lang>("en");
  const [editingSlug, setEditingSlug] = useState(false);
  const uid = useId();
  const copy = form.translations[tab];
  const fid = (field: string) => `${uid}-${tab}-${field}`;

  const setCopy = (patch: Partial<AdminProductCopy>) =>
    update((f) => {
      const translations = { ...f.translations, [tab]: { ...f.translations[tab], ...patch } };
      const autoSlug = isNew && !slugTouched && tab === "en" && patch.name !== undefined;
      return autoSlug ? { translations, slug: slugify(patch.name!) } : { translations };
    });

  // Jump to the tab holding the first error after a failed save.
  const tabError = (lang: Lang) => Object.keys(errors).some((k) => k.startsWith(`${lang}.`));
  const [lastErrors, setLastErrors] = useState(errors);
  if (lastErrors !== errors) {
    setLastErrors(errors);
    if (!tabError(tab) && tabError(tab === "en" ? "ar" : "en")) setTab(tab === "en" ? "ar" : "en");
  }

  const dir = tab === "ar" ? "rtl" : "ltr";

  return (
    <SectionCard title={e.content} lead={e.contentLead}>
      <div role="tablist" className="mb-5 inline-flex rounded-full border border-cream-200 bg-cream-50 p-0.5">
        {TABS.map(({ lang, label }) => {
          const complete = copyComplete(form.translations[lang]);
          return (
            <button
              key={lang}
              type="button"
              role="tab"
              aria-selected={tab === lang}
              onClick={() => setTab(lang)}
              className={cn(
                "flex h-8 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition-colors",
                tab === lang ? "bg-white text-cocoa-900 shadow-sm" : "text-taupe-600 hover:text-cocoa-900",
              )}
            >
              <span lang={lang}>{label}</span>
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  tabError(lang) ? "bg-sale" : complete ? "bg-sage" : "bg-sand-300",
                )}
                title={complete ? e.complete : e.incomplete}
                aria-label={complete ? e.complete : e.incomplete}
              />
            </button>
          );
        })}
      </div>

      <div key={tab} lang={tab} dir={dir} className="grid gap-4 animate-[page-in_250ms_ease-out_backwards]">
        <Field id={fid("name")} label={e.name} error={errors[`${tab}.name`]}>
          <input
            id={fid("name")}
            value={copy.name}
            onChange={(ev) => setCopy({ name: ev.target.value })}
            aria-invalid={!!errors[`${tab}.name`]}
            className={inputClass(errors[`${tab}.name`])}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
          <Field id={fid("subtitle")} label={e.subtitle} hint={e.subtitleHint} aside={e.optional}>
            <input
              id={fid("subtitle")}
              value={copy.subtitle}
              onChange={(ev) => setCopy({ subtitle: ev.target.value })}
              className={inputClass()}
            />
          </Field>
          <Field id={fid("size")} label={e.size}>
            <input
              id={fid("size")}
              value={copy.size}
              placeholder={tab === "ar" ? e.sizePlaceholderAr : e.sizePlaceholderEn}
              onChange={(ev) => setCopy({ size: ev.target.value })}
              className={inputClass()}
            />
          </Field>
        </div>
        <Field id={fid("description")} label={e.description}>
          <textarea
            id={fid("description")}
            rows={4}
            value={copy.description}
            onChange={(ev) => setCopy({ description: ev.target.value })}
            className={textareaClass()}
          />
        </Field>
        <Field id={fid("how")} label={e.howToUse}>
          <textarea
            id={fid("how")}
            rows={3}
            value={copy.howToUse}
            onChange={(ev) => setCopy({ howToUse: ev.target.value })}
            className={textareaClass()}
          />
        </Field>
        <Field id={fid("ingredients")} label={e.ingredients}>
          <ChipInput
            id={fid("ingredients")}
            dir={dir}
            value={copy.keyIngredients}
            onChange={(keyIngredients) => setCopy({ keyIngredients })}
            placeholder={e.ingredientsPlaceholder}
            removeLabel={(name) => e.removeIngredient.replace("{name}", name)}
          />
        </Field>
      </div>

      {/* Slug is shared by both languages. */}
      <div className="mt-5 border-t border-cream-200 pt-4">
        <Field
          id={`${uid}-slug`}
          label={e.slug}
          error={errors.slug}
          hint={isNew && !slugTouched ? e.slugAuto : undefined}
        >
          <div dir="ltr" className="flex items-center gap-2 tabular-nums">
            <div
              className={cn(
                "flex h-11 min-w-0 flex-1 items-center rounded-xl border bg-cream-50 ps-3.5 text-[13.5px]",
                errors.slug ? "border-sale" : "border-cream-200",
                editingSlug && "bg-white focus-within:border-cocoa-900",
              )}
            >
              <span className="shrink-0 text-taupe-500">/product/</span>
              {editingSlug ? (
                <input
                  id={`${uid}-slug`}
                  autoFocus
                  value={form.slug}
                  onChange={(ev) => {
                    onSlugTouched();
                    update({ slug: ev.target.value.toLowerCase().replace(/\s+/g, "-") });
                  }}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter") {
                      ev.preventDefault();
                      setEditingSlug(false);
                    }
                  }}
                  aria-invalid={!!errors.slug}
                  className="h-full min-w-0 flex-1 bg-transparent pe-3.5 font-medium text-cocoa-900 outline-none"
                />
              ) : (
                <span className="truncate pe-3.5 font-medium text-cocoa-900">
                  {form.slug || "—"}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setEditingSlug((v) => !v)}
              className="h-11 shrink-0 rounded-full border border-cream-200 px-4 text-[13px] font-medium text-cocoa-900 transition-colors hover:bg-cream-100"
            >
              {editingSlug ? e.slugDone : e.slugEdit}
            </button>
          </div>
        </Field>
      </div>
    </SectionCard>
  );
}
