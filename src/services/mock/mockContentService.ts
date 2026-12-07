import type { HeroBannerImage } from "@/types";
import type { AdminContentService, ContentService, DemoDataService } from "../contracts";
import { useContentStore } from "@/store/contentStore";
import { useCatalogStore } from "@/store/catalogStore";
import { useInventoryStore } from "@/store/inventoryStore";
import { useBrandStore } from "@/store/brandStore";
import { useCouponStore } from "@/store/couponStore";
import { useReviewStore } from "@/store/reviewStore";
import { withLatency } from "./latency";

const content = () => useContentStore.getState();

export const mockContentService: ContentService = {
  async getHeroSlides(lang = "en") {
    const slides = content()
      .hero.filter((s) => s.active)
      .map((s) => {
        const mobile: HeroBannerImage | undefined = s.mobileImage?.[lang];
        return {
          id: s.id,
          alt: s.alt[lang] || s.alt.en,
          href: s.href,
          image: s.image[lang]?.url ? s.image[lang] : s.image.en,
          mobileImage: mobile?.url ? mobile : undefined,
          title: s.title?.[lang] || undefined,
          subtitle: s.subtitle?.[lang] || undefined,
          ctaLabel: s.ctaLabel?.[lang] || undefined,
        };
      });
    return withLatency(slides, 0);
  },
  async getConcernTiles(lang = "en") {
    return withLatency(
      content().tiles.map((t) => ({
        id: t.id,
        label: t.label[lang] || t.label.en,
        href: t.href,
        image: { url: t.image, alt: t.alt[lang] || t.alt.en },
      })),
      0,
    );
  },
  async getTickerMessages(lang = "en") {
    return withLatency(
      content()
        .ticker.map((m) => m.text[lang] || m.text.en)
        .filter(Boolean),
      0,
    );
  },
};

export const mockAdminContentService: AdminContentService = {
  async getContent() {
    const { hero, tiles, ticker, landings } = content();
    return withLatency({ hero, tiles, ticker, landings }, 60);
  },
  async saveHeroSlides(slides) {
    content().setHero(slides);
    return withLatency(undefined, 200);
  },
  async saveConcernTiles(tiles) {
    content().setTiles(tiles);
    return withLatency(undefined, 200);
  },
  async saveTicker(messages) {
    content().setTicker(messages);
    return withLatency(undefined, 200);
  },
  async saveLanding(key, landing) {
    content().setLanding(key, landing);
    return withLatency(undefined, 200);
  },
};

export const mockDemoDataService: DemoDataService = {
  async resetAllDemoData() {
    // Each store writes its seeded state (rather than removing its key), so other tabs
    // receive a `storage` event and re-render; uploaded image data URLs go with the old state.
    useCatalogStore.getState().reset();
    useInventoryStore.getState().reset();
    useBrandStore.getState().reset();
    useCouponStore.getState().reset();
    useReviewStore.getState().reset();
    useContentStore.getState().reset();
    return withLatency(undefined, 400);
  },
};
