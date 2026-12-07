import { useId, useState } from "react";
import type { Benefit, Concern, Formulation, ProductType, SkinType } from "@/types";
import { useAdminT } from "../../i18n";
import { CATEGORY_SLUGS, categoryLabel, taxonomyOptions } from "../../productForm";
import { Field, inputClass, PillGroup, SectionCard, SelectInput } from "../form";
import type { SectionProps } from "./types";

const NEW_BRAND = "__new__";

/** Brand, category, formulation and the multi-select beauty facets. */
export function TaxonomyCard({ form, update, errors, brands }: SectionProps & { brands: string[] }) {
  const { t, lang } = useAdminT();
  const e = t.editor;
  const uid = useId();
  // A brand typed here that isn't in the list yet keeps the "new brand" field open.
  const [addingBrand, setAddingBrand] = useState(false);
  const known = brands.includes(form.brand);
  const showNewBrand = addingBrand || (!!form.brand && !known);

  return (
    <SectionCard title={e.taxonomy} lead={e.taxonomyLead}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id={`${uid}-brand`} label={e.brand} error={errors.brand}>
          <SelectInput
            id={`${uid}-brand`}
            value={showNewBrand ? NEW_BRAND : form.brand}
            error={errors.brand}
            onChange={(v) => {
              if (v === NEW_BRAND) {
                setAddingBrand(true);
                update({ brand: "" });
              } else {
                setAddingBrand(false);
                update({ brand: v });
              }
            }}
          >
            <option value="" disabled>
              {e.brandPlaceholder}
            </option>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
            <option value={NEW_BRAND}>{e.newBrand}</option>
          </SelectInput>
        </Field>
        <Field id={`${uid}-category`} label={e.category}>
          <SelectInput id={`${uid}-category`} value={form.categorySlug} onChange={(v) => update({ categorySlug: v })}>
            {CATEGORY_SLUGS.map((slug) => (
              <option key={slug} value={slug}>
                {categoryLabel(slug, lang)}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field id={`${uid}-formulation`} label={e.formulation}>
          <SelectInput
            id={`${uid}-formulation`}
            value={form.formulation}
            onChange={(v) => update({ formulation: v as Formulation })}
          >
            {taxonomyOptions<Formulation>("formulations", lang).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </SelectInput>
        </Field>
      </div>

      {showNewBrand && (
        <div className="mt-4 max-w-sm">
          <Field id={`${uid}-new-brand`} label={e.newBrandName} error={errors.brand}>
            <input
              id={`${uid}-new-brand`}
              dir="ltr"
              autoFocus={addingBrand}
              value={form.brand}
              onChange={(ev) => update({ brand: ev.target.value })}
              className={inputClass(errors.brand)}
            />
          </Field>
        </div>
      )}

      <div className="mt-6 grid gap-6 border-t border-cream-200 pt-6">
        <PillGroup<ProductType>
          label={e.productTypes}
          options={taxonomyOptions<ProductType>("productTypes", lang)}
          value={form.productTypes}
          onChange={(productTypes) => update({ productTypes })}
        />
        <PillGroup<Concern>
          label={e.concerns}
          options={taxonomyOptions<Concern>("concerns", lang)}
          value={form.concerns}
          onChange={(concerns) => update({ concerns })}
        />
        <PillGroup<SkinType>
          label={e.skinTypes}
          options={taxonomyOptions<SkinType>("skinTypes", lang)}
          value={form.skinTypes}
          onChange={(skinTypes) => update({ skinTypes })}
        />
        <PillGroup<Benefit>
          label={e.benefits}
          options={taxonomyOptions<Benefit>("benefits", lang)}
          value={form.benefits}
          onChange={(benefits) => update({ benefits })}
        />
      </div>
    </SectionCard>
  );
}
