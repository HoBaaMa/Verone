import { useMemo } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AdminProduct, Product } from "@/types";
import type { Lang } from "@/i18n/config";
import { products as seedProducts } from "@/data/mock/products";
import { productsAr } from "@/data/mock/i18n/products.ar";
import { useInventoryStore } from "./inventoryStore";
import { reviewSummary, useReviewStore } from "./reviewStore";

/** A catalog record as persisted: everything but units on hand, which live in the inventory store. */
export type CatalogRecord = Omit<AdminProduct, "stock">;

/** Seed product → bilingual record. Products without Arabic copy reuse English. */
function fromSeed(p: Product): CatalogRecord {
  const ar = productsAr[p.id];
  const en = {
    name: p.name,
    subtitle: p.subtitle,
    size: p.size,
    description: p.description,
    howToUse: p.howToUse,
    keyIngredients: p.keyIngredients,
  };
  return {
    id: p.id,
    slug: p.slug,
    brand: p.brand,
    categorySlug: p.categorySlug,
    prices: p.prices,
    translations: {
      en,
      ar: ar
        ? {
            name: ar.name,
            subtitle: ar.subtitle,
            size: ar.size,
            description: ar.description,
            howToUse: ar.howToUse,
            keyIngredients: ar.keyIngredients,
          }
        : en,
    },
    images: p.images.map((img, i) => ({ url: img.url, alt: { en: img.alt, ar: ar?.imageAlts[i] ?? img.alt } })),
    formulation: p.formulation,
    productTypes: p.productTypes,
    concerns: p.concerns,
    skinTypes: p.skinTypes,
    benefits: p.benefits,
    inStock: p.inStock,
    isBestSeller: p.isBestSeller,
    isNew: p.isNew,
    rating: p.rating,
    reviewCount: p.reviewCount,
    popularity: p.popularity,
    createdAt: p.createdAt,
    updatedAt: p.createdAt,
  };
}

const SEED_RECORDS = seedProducts.map(fromSeed);
const SEED_IDS = new Set(SEED_RECORDS.map((r) => r.id));

interface CatalogState {
  /** Created or edited records keyed by id; seed products not listed here are unchanged. */
  edits: Record<string, CatalogRecord>;
  /** Ids removed from the catalog (seed or created). */
  deleted: string[];
  save: (record: CatalogRecord) => void;
  remove: (ids: string[]) => void;
  reset: () => void;
}

/**
 * The live catalog shared by the storefront and the dashboard. Only changes
 * against the seed are persisted, so seed updates still ship to visitors.
 */
export const useCatalogStore = create<CatalogState>()(
  persist(
    (set) => ({
      edits: {},
      deleted: [],
      save: (record) =>
        set((s) => ({
          edits: { ...s.edits, [record.id]: record },
          deleted: s.deleted.filter((id) => id !== record.id),
        })),
      remove: (ids) =>
        set((s) => {
          const edits = { ...s.edits };
          // Drop the saved record (and any uploaded image data in it); seed products are also tombstoned.
          for (const id of ids) delete edits[id];
          return { edits, deleted: [...new Set([...s.deleted, ...ids.filter((id) => SEED_IDS.has(id))])] };
        }),
      // Writes an empty diff rather than removing the key, so other tabs get a `storage`
      // event with the reset state and re-render; uploaded image data URLs live only in `edits`.
      reset: () => set({ edits: {}, deleted: [] }),
    }),
    { name: "verone-catalog", version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

let cache: { edits: CatalogState["edits"]; deleted: string[]; records: CatalogRecord[] } | null =
  null;

/** Current catalog records: seed order first, then products created in the dashboard. */
export function catalogRecords(): CatalogRecord[] {
  const { edits, deleted } = useCatalogStore.getState();
  if (cache && cache.edits === edits && cache.deleted === deleted) return cache.records;
  const gone = new Set(deleted);
  const records = [
    ...SEED_RECORDS.filter((r) => !gone.has(r.id)).map((r) => edits[r.id] ?? r),
    ...Object.values(edits)
      .filter((r) => !SEED_IDS.has(r.id))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  ];
  cache = { edits, deleted, records };
  return records;
}

export const isSeedProduct = (id: string) => SEED_IDS.has(id);

/** Storefront view of a record in one language. Out of stock when switched off or at zero units. */
export function toProduct(record: CatalogRecord, lang: Lang = "en"): Product {
  const units = useInventoryStore.getState().stock[record.id] ?? Infinity;
  const copy = record.translations[lang];
  const { en, ar } = record.translations;
  return {
    id: record.id,
    slug: record.slug,
    brand: record.brand,
    categorySlug: record.categorySlug,
    prices: record.prices,
    name: copy.name,
    subtitle: copy.subtitle,
    size: copy.size,
    description: copy.description,
    howToUse: copy.howToUse,
    keyIngredients: copy.keyIngredients,
    titles: {
      en: { name: en.name, subtitle: en.subtitle, size: en.size },
      ar: { name: ar.name, subtitle: ar.subtitle, size: ar.size },
    },
    images: record.images.map((img) => ({ url: img.url, alt: img.alt[lang] || img.alt.en })),
    benefits: record.benefits,
    skinTypes: record.skinTypes,
    formulation: record.formulation,
    productTypes: record.productTypes,
    concerns: record.concerns,
    inStock: record.inStock && units > 0,
    isBestSeller: record.isBestSeller,
    isNew: record.isNew,
    ...liveRating(record.id),
    popularity: record.popularity,
    createdAt: record.createdAt,
  };
}

/** Rating and review count from approved reviews, so moderation shows on the storefront at once. */
export function liveRating(productId: string) {
  const { average, count } = reviewSummary(productId);
  return { rating: Math.round(average * 10) / 10, reviewCount: count };
}

/** Live catalog records for React components; updates on every save, delete or reset. */
export function useCatalogRecords(): CatalogRecord[] {
  const edits = useCatalogStore((s) => s.edits);
  const deleted = useCatalogStore((s) => s.deleted);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => catalogRecords(), [edits, deleted]);
}

/**
 * Changes whenever products or stock change. Use as a dependency so catalog
 * reads refetch after edits in the dashboard, checkout or another tab.
 */
export function useCatalogRevision() {
  const edits = useCatalogStore((s) => s.edits);
  const deleted = useCatalogStore((s) => s.deleted);
  const stock = useInventoryStore((s) => s.stock);
  const reviews = useReviewStore((s) => s.reviews);
  return useMemo(() => ({ edits, deleted, stock, reviews }), [edits, deleted, stock, reviews]);
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === "verone-catalog") void useCatalogStore.persist.rehydrate();
  });
}
