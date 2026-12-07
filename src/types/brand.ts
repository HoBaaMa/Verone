import type { Localized } from "@/i18n/config";

/** A brand as managed in the dashboard and shown on the storefront. */
export interface Brand {
  id: string;
  slug: string;
  /** Display name; also the value stored on each product's `brand` field. */
  name: string;
  tagline: Localized;
  story: Localized;
  /** Country of origin, e.g. "Egypt", "France", "South Korea". */
  origin: string;
  /** Brand colour for accents, marquee bands and dashboard charts. */
  accentColor: string;
  logoUrl?: string;
  featured: boolean;
  /** Inactive brands disappear from the brands directory, menus and their landing page. */
  active: boolean;
}

export type UpsertBrandRequest = Omit<Brand, "id">;

export class BrandError extends Error {
  constructor(
    public code: "slug_taken" | "name_taken" | "has_products" | "not_found",
    message: string,
    public productCount = 0,
  ) {
    super(message);
    this.name = "BrandError";
  }
}
