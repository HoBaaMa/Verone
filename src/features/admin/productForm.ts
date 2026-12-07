import type {
  AdminProduct,
  AdminProductCopy,
  AdminProductImage,
  Benefit,
  CollectionId,
  Concern,
  Formulation,
  ProductType,
  SkinType,
  UpsertProductRequest,
} from "@/types";
import type { Lang } from "@/i18n/config";
import { categories } from "@/data/mock/categories";
import { localizeCategory } from "@/data/mock/i18n/localize";
import { COLLECTIONS } from "@/config/collections";
import { facetText } from "@/data/mock/taxonomy";
import type { AdminMessages } from "./i18n";

/* ---------- Labels ---------- */

export const CATEGORY_SLUGS = categories.map((c) => c.slug);

export const categoryLabel = (slug: string, lang: Lang) => {
  const c = categories.find((x) => x.slug === slug);
  return c ? localizeCategory(c, lang).name : slug;
};

export const COLLECTION_IDS = Object.keys(COLLECTIONS) as CollectionId[];
export const collectionLabel = (id: CollectionId, lang: Lang) => COLLECTIONS[id].label[lang];

/** Taxonomy options in the admin's language; values never change. */
export function taxonomyOptions<T extends string>(
  key: "productTypes" | "concerns" | "skinTypes" | "benefits" | "formulations",
  lang: Lang,
) {
  const { labels } = facetText(key, lang);
  return Object.entries(labels).map(([value, label]) => ({ value: value as T, label }));
}

/* ---------- Slugs ---------- */

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const slugify = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

/* ---------- Images ---------- */

/**
 * Reads an uploaded image as a compact data URL (longest side 1200 px, WebP)
 * so demo uploads fit comfortably in localStorage.
 */
export async function imageFileToDataUrl(file: File, maxSide = 1200): Promise<string> {
  const source = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = source;
  });
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.85);
}

export const isImageUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
};

/* ---------- Form state ---------- */

/** Editor state: numbers stay as typed strings until save. */
export interface ProductFormState {
  slug: string;
  brand: string;
  categorySlug: string;
  formulation: Formulation;
  translations: { en: AdminProductCopy; ar: AdminProductCopy };
  images: AdminProductImage[];
  productTypes: ProductType[];
  concerns: Concern[];
  skinTypes: SkinType[];
  benefits: Benefit[];
  usdPrice: string;
  usdCompare: string;
  egpPrice: string;
  egpCompare: string;
  stock: string;
  inStock: boolean;
  isBestSeller: boolean;
  isNew: boolean;
}

const emptyCopy = (): AdminProductCopy => ({
  name: "",
  subtitle: "",
  size: "",
  description: "",
  howToUse: "",
  keyIngredients: [],
});

const str = (n: number | undefined) => (n === undefined ? "" : String(n));

export function toFormState(product?: AdminProduct | null): ProductFormState {
  if (!product)
    return {
      slug: "",
      brand: "",
      categorySlug: CATEGORY_SLUGS[0],
      formulation: "cream",
      translations: { en: emptyCopy(), ar: emptyCopy() },
      images: [],
      productTypes: [],
      concerns: [],
      skinTypes: [],
      benefits: [],
      usdPrice: "",
      usdCompare: "",
      egpPrice: "",
      egpCompare: "",
      stock: "0",
      inStock: true,
      isBestSeller: false,
      isNew: true,
    };
  return {
    slug: product.slug,
    brand: product.brand,
    categorySlug: product.categorySlug,
    formulation: product.formulation,
    translations: structuredClone(product.translations),
    images: structuredClone(product.images),
    productTypes: [...product.productTypes],
    concerns: [...product.concerns],
    skinTypes: [...product.skinTypes],
    benefits: [...product.benefits],
    usdPrice: str(product.prices.USD.price),
    usdCompare: str(product.prices.USD.compareAtPrice),
    egpPrice: str(product.prices.EGP?.price),
    egpCompare: str(product.prices.EGP?.compareAtPrice),
    stock: String(product.stock),
    inStock: product.inStock,
    isBestSeller: product.isBestSeller,
    isNew: product.isNew,
  };
}

const num = (s: string) => (s.trim() === "" ? undefined : Number(s));

export function toRequest(f: ProductFormState): UpsertProductRequest {
  const trimCopy = (c: AdminProductCopy): AdminProductCopy => ({
    name: c.name.trim(),
    subtitle: c.subtitle.trim(),
    size: c.size.trim(),
    description: c.description.trim(),
    howToUse: c.howToUse.trim(),
    keyIngredients: c.keyIngredients,
  });
  const egpPrice = num(f.egpPrice);
  return {
    slug: f.slug.trim(),
    brand: f.brand.trim(),
    categorySlug: f.categorySlug,
    formulation: f.formulation,
    translations: { en: trimCopy(f.translations.en), ar: trimCopy(f.translations.ar) },
    images: f.images.map((img) => ({
      url: img.url,
      alt: { en: img.alt.en.trim(), ar: img.alt.ar.trim() },
    })),
    productTypes: f.productTypes,
    concerns: f.concerns,
    skinTypes: f.skinTypes,
    benefits: f.benefits,
    prices: {
      USD: { price: num(f.usdPrice)!, compareAtPrice: num(f.usdCompare) },
      ...(egpPrice !== undefined
        ? { EGP: { price: egpPrice, compareAtPrice: num(f.egpCompare) } }
        : {}),
    },
    stock: Math.round(Number(f.stock)),
    inStock: f.inStock,
    isBestSeller: f.isBestSeller,
    isNew: f.isNew,
  };
}

/** Required per-language fields, used for tab completion dots. */
export const copyComplete = (c: AdminProductCopy) => c.name.trim() !== "";

export type FormErrors = Partial<Record<string, string>>;

/** Inline validation messages keyed by field path ("en.name", "usdPrice", …). */
export function validate(f: ProductFormState, e: AdminMessages["editor"]): FormErrors {
  const errors: FormErrors = {};
  for (const lang of ["en", "ar"] as const)
    if (!f.translations[lang].name.trim()) errors[`${lang}.name`] = e.errRequired;
  if (!f.slug.trim()) errors.slug = e.errRequired;
  else if (!SLUG_PATTERN.test(f.slug.trim())) errors.slug = e.errSlug;
  if (!f.brand.trim()) errors.brand = e.errRequired;

  const price = (key: "usdPrice" | "egpPrice", compareKey: "usdCompare" | "egpCompare", required: boolean) => {
    const p = num(f[key]);
    const c = num(f[compareKey]);
    if (p === undefined) {
      if (required) errors[key] = e.errRequired;
    } else if (!Number.isFinite(p) || p <= 0) errors[key] = e.errPrice;
    if (c !== undefined && (!Number.isFinite(c) || p === undefined || !(c > p)))
      errors[compareKey] = e.errCompare;
  };
  price("usdPrice", "usdCompare", true);
  price("egpPrice", "egpCompare", false);

  const stock = Number(f.stock);
  if (f.stock.trim() === "" || !Number.isInteger(stock) || stock < 0) errors.stock = e.errStock;
  if (!f.images.length) errors.images = e.errImages;
  return errors;
}

/** Live discount for a price pair, or 0 when not a valid sale. */
export const discountFrom = (price: string, compare: string) => {
  const p = num(price);
  const c = num(compare);
  return p && c && c > p ? Math.round((1 - p / c) * 100) : 0;
};
