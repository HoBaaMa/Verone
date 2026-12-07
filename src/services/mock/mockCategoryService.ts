import type { Category } from "@/types";
import type { Lang } from "@/i18n/config";
import type { CategoryService } from "../contracts";
import { categories } from "@/data/mock/categories";
import { localizeCategory } from "@/data/mock/i18n/localize";
import { landingKey, useContentStore } from "@/store/contentStore";
import { withLatency } from "./latency";

/** Category copy edited in the dashboard overrides the seed. */
function withContent(category: Category, lang: Lang): Category {
  const edit = useContentStore.getState().landings[landingKey("category", category.slug)];
  const base = localizeCategory(category, lang);
  if (!edit) return base;
  return {
    ...base,
    name: edit.label[lang] || base.name,
    headline: edit.headline[lang] || base.headline,
    description: edit.description[lang] || base.description,
    image: edit.heroImage || base.image,
  };
}

export const mockCategoryService: CategoryService = {
  async getCategories(lang = "en") {
    return withLatency(
      categories.map((c) => withContent(c, lang)),
      0,
    );
  },
  async getCategoryBySlug(slug, lang = "en") {
    const category = categories.find((c) => c.slug === slug);
    return withLatency(category ? withContent(category, lang) : null, 0);
  },
};
