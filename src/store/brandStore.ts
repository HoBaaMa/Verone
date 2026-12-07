import { useMemo } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { syncAcrossTabs } from "./syncTabs";
import type { Brand } from "@/types";
import { BRANDS } from "@/config/brands";
import { products } from "@/data/mock/products";

/** Seed brands: the configured brand menu plus any brand that only appears on products. */
function seedBrands(): Brand[] {
  const configured: Brand[] = BRANDS.map((b) => ({
    id: `b-${b.slug}`,
    slug: b.slug,
    name: b.name,
    tagline: b.page?.tagline ?? {
      en: `Everyday care by ${b.name}`,
      ar: `عناية يومية من ${b.name}`,
    },
    story: b.page?.intro ?? {
      en: `${b.name} formulates accessible, dermatologist-minded essentials for skin, hair and body.`,
      ar: `تقدّم ${b.name} أساسيات عناية ميسّرة بمعايير الأطباء للبشرة والشعر والجسم.`,
    },
    origin: "Egypt",
    accentColor: b.page?.accentColor ?? "#4a322e",
    logoUrl: b.logo,
    featured: !!b.page,
    active: true,
  }));
  const extra = [...new Set(products.map((p) => p.brand))]
    .filter((name) => !configured.some((b) => b.name === name))
    .map<Brand>((name) => ({
      id: `b-${name.toLowerCase()}`,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name,
      tagline: { en: name, ar: name },
      story: { en: "", ar: "" },
      origin: "Egypt",
      accentColor: "#4a322e",
      featured: false,
      active: true,
    }));
  return [...configured, ...extra];
}

export const SEED_BRANDS = seedBrands();

interface BrandState {
  brands: Brand[];
  save: (brand: Brand) => void;
  remove: (id: string) => void;
  reset: () => void;
}

export const useBrandStore = create<BrandState>()(
  persist(
    (set) => ({
      brands: SEED_BRANDS,
      save: (brand) =>
        set((s) => ({
          brands: s.brands.some((b) => b.id === brand.id)
            ? s.brands.map((b) => (b.id === brand.id ? brand : b))
            : [...s.brands, brand],
        })),
      remove: (id) => set((s) => ({ brands: s.brands.filter((b) => b.id !== id) })),
      reset: () => set({ brands: SEED_BRANDS }),
    }),
    { name: "verone-brands", version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

export const findBrandByName = (name: string) =>
  useBrandStore.getState().brands.find((b) => b.name === name);

/** Brand accent colour for charts and accents; cocoa for unknown brands. */
export const useBrandColor = () => {
  const brands = useBrandStore((s) => s.brands);
  return (name: string) => brands.find((b) => b.name === name)?.accentColor ?? "#4a322e";
};

syncAcrossTabs("verone-brands", useBrandStore);

/** Active brands, A–Z, for storefront menus and the brands directory. */
export function useActiveBrands() {
  const brands = useBrandStore((s) => s.brands);
  return useMemo(
    () => brands.filter((b) => b.active).sort((a, b) => a.name.localeCompare(b.name)),
    [brands],
  );
}

export const brandLogo = (name: string) => findBrandByName(name)?.logoUrl;
