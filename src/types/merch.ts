import type { Localized } from "@/i18n/config";
import type { CollectionId } from "./product";
import type { HeroBannerImage } from "./content";

/**
 * Homepage banner as managed in the dashboard. Seeded banners carry their copy
 * in the artwork (one image per language); optional overlay text is drawn on
 * top for plain photography uploaded later.
 */
export interface HeroSlideRecord {
  id: string;
  active: boolean;
  href: string;
  /** Describes the artwork, including any text it contains. */
  alt: Localized;
  image: Localized<HeroBannerImage>;
  mobileImage?: Localized<HeroBannerImage | undefined>;
  title?: Localized;
  subtitle?: Localized;
  ctaLabel?: Localized;
}

export interface ConcernTileRecord {
  id: string;
  label: Localized;
  href: string;
  image: string;
  alt: Localized;
}

export interface TickerMessage {
  id: string;
  text: Localized;
}

/** Editable copy and hero art for a collection or category landing page. */
export interface LandingContent {
  label: Localized;
  headline: Localized;
  description: Localized;
  heroImage: string;
  heroAlt: Localized;
}

export type LandingKey = { kind: "collection"; id: CollectionId } | { kind: "category"; id: string };
