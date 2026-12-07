import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { syncAcrossTabs } from "./syncTabs";
import type {
  CollectionId,
  ConcernTileRecord,
  HeroSlideRecord,
  LandingContent,
  TickerMessage,
} from "@/types";
import { heroSlides } from "@/data/mock/heroSlides";
import { concernTiles } from "@/data/mock/concerns";
import { categories } from "@/data/mock/categories";
import { categoriesAr, concernTilesAr, heroSlidesAr } from "@/data/mock/i18n/content.ar";
import { COLLECTIONS } from "@/config/collections";

const seedHero = (): HeroSlideRecord[] =>
  heroSlides.map((s) => {
    const ar = heroSlidesAr[s.id];
    return {
      id: s.id,
      active: true,
      href: s.href,
      alt: { en: s.alt, ar: ar?.alt ?? s.alt },
      image: { en: s.image, ar: ar?.image ?? s.image },
      // Arabic artwork has no separate mobile crop.
      mobileImage: s.mobileImage ? { en: s.mobileImage, ar: undefined } : undefined,
    };
  });

const seedTiles = (): ConcernTileRecord[] =>
  concernTiles.map((t) => ({
    id: t.id,
    label: { en: t.label, ar: concernTilesAr[t.id]?.label ?? t.label },
    href: t.href,
    image: t.image.url,
    alt: { en: t.image.alt, ar: concernTilesAr[t.id]?.alt ?? t.image.alt },
  }));

const seedTicker = (): TickerMessage[] => [
  { id: "t-deals", text: { en: "Up to 60% off Deals", ar: "عروض بخصم حتى 60%" } },
  {
    id: "t-shipping",
    text: { en: "Free delivery over E£1,500 · $50", ar: "توصيل مجاني للطلبات فوق 1,500 ج.م" },
  },
  {
    id: "t-cod",
    text: { en: "Cash on delivery across Egypt", ar: "الدفع عند الاستلام في كل أنحاء مصر" },
  },
];

/** Landing copy keyed `collection:<id>` or `category:<slug>`. */
const seedLandings = (): Record<string, LandingContent> => {
  const out: Record<string, LandingContent> = {};
  for (const c of Object.values(COLLECTIONS))
    out[`collection:${c.id}`] = {
      label: c.label,
      headline: c.headline,
      description: c.description,
      heroImage: c.heroImage,
      heroAlt: c.heroAlt,
    };
  for (const c of categories) {
    const ar = categoriesAr[c.slug];
    out[`category:${c.slug}`] = {
      label: { en: c.name, ar: ar?.name ?? c.name },
      headline: { en: c.headline, ar: ar?.headline ?? c.headline },
      description: { en: c.description, ar: ar?.description ?? c.description },
      heroImage: c.image,
      heroAlt: { en: c.headline, ar: ar?.headline ?? c.headline },
    };
  }
  return out;
};

export const landingKey = (kind: "collection" | "category", id: string) => `${kind}:${id}`;

interface ContentState {
  hero: HeroSlideRecord[];
  tiles: ConcernTileRecord[];
  ticker: TickerMessage[];
  landings: Record<string, LandingContent>;
  setHero: (hero: HeroSlideRecord[]) => void;
  setTiles: (tiles: ConcernTileRecord[]) => void;
  setTicker: (ticker: TickerMessage[]) => void;
  setLanding: (key: string, content: LandingContent) => void;
  reset: () => void;
}

const seed = () => ({
  hero: seedHero(),
  tiles: seedTiles(),
  ticker: seedTicker(),
  landings: seedLandings(),
});

/** Merchandised storefront content (banners, concern tiles, ticker, landing copy). */
export const useContentStore = create<ContentState>()(
  persist(
    (set) => ({
      ...seed(),
      setHero: (hero) => set({ hero }),
      setTiles: (tiles) => set({ tiles }),
      setTicker: (ticker) => set({ ticker }),
      setLanding: (key, content) => set((s) => ({ landings: { ...s.landings, [key]: content } })),
      reset: () => set(seed()),
    }),
    {
      name: "verone-content",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // New collections/categories in code get seeded copy; saved edits win.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ContentState>;
        return { ...current, ...p, landings: { ...current.landings, ...(p.landings ?? {}) } };
      },
    },
  ),
);

/** Live landing copy for a collection, for synchronous reads in navigation and heroes. */
export const useCollectionContent = (id: CollectionId) =>
  useContentStore((s) => s.landings[landingKey("collection", id)]);

/** Live collection label lookup for menus; falls back to the configured label. */
export function useCollectionLabel() {
  const landings = useContentStore((s) => s.landings);
  return (id: CollectionId) => landings[landingKey("collection", id)]?.label ?? COLLECTIONS[id].label;
}

syncAcrossTabs("verone-content", useContentStore);
