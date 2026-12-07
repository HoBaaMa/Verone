import type { Localized } from "@/i18n/config";

/**
 * Brands shown in the desktop Brands menu. Logos share one 195×103 canvas with
 * matching padding, so every card reads at the same visual weight.
 * `slug` is used for the (upcoming) brand pages at `/brands/:slug`.
 */
export interface BrandEntry {
  slug: string;
  name: string;
  logo: string;
  /** Designed brand page (English and Arabic). Brands without one show "Coming soon". */
  page?: BrandPageContent;
}

export interface BrandPageContent {
  headline: Localized<{ lead: string; accent: string }>;
  intro: Localized;
  /** Brand colour for the headline accent and the closing marquee band. */
  accentColor: string;
  /** Looping line in the marquee band at the end of the page. */
  tagline: Localized;
  hero: { image: string; alt: Localized; width: number; height: number };
}

const logo = (file: string) => `${import.meta.env.BASE_URL}assets/brands/${file}`;

export const BRANDS: BrandEntry[] = [
  {
    slug: "capixy",
    name: "Capixy",
    logo: logo("capixy.webp"),
    page: {
      headline: {
        en: { lead: "Hair science,", accent: "stronger growth" },
        ar: { lead: "علم الشعر،", accent: "لنموٍّ أقوى" },
      },
      intro: {
        en: "Science-led hair care for every stage. Targeted formulas developed to support hair growth, reduce hair fall and care for the scalp and hair fiber.",
        ar: "عناية بالشعر يقودها العلم لكل مرحلة. تركيبات موجّهة طُوّرت لدعم نمو الشعر وتقليل تساقطه والعناية بفروة الرأس وألياف الشعر.",
      },
      accentColor: "#6e1f37",
      tagline: {
        en: "Stronger hair starts at the root.",
        ar: "الشعر الأقوى يبدأ من الجذور.",
      },
      hero: {
        image: logo("capixy-hero.webp"),
        alt: {
          en: "Woman with long curly hair holding the Capixy Hair Fertilizer lashes serum beside her eye",
          ar: "امرأة بشعر طويل مجعّد تمسك سيروم الرموش Capixy Hair Fertilizer بجانب عينها",
        },
        width: 1200,
        height: 800,
      },
    },
  },
  {
    slug: "vacation",
    name: "Vacation",
    logo: logo("vacation.webp"),
    page: {
      headline: {
        en: { lead: "Skin science,", accent: "made for life" },
        ar: { lead: "علم البشرة،", accent: "صُنع للحياة" },
      },
      intro: {
        en: "Science-backed skincare made for everyday life. Targeted solutions for sun protection, hydration, acne, pigmentation and healthy-looking skin from face to body.",
        ar: "عناية بالبشرة مدعومة بالعلم ومصمّمة للحياة اليومية. حلول موجّهة للحماية من الشمس والترطيب وحب الشباب والتصبّغات وبشرة صحية المظهر من الوجه إلى الجسم.",
      },
      accentColor: "#14608f",
      tagline: {
        en: "Sun protection that feels like a holiday.",
        ar: "حماية من الشمس كأنها عطلة.",
      },
      hero: {
        image: logo("vacation-hero.webp"),
        alt: {
          en: "Smiling woman holding an orange slice over one eye and the Vacation Vitamin C Serum 10% in her other hand",
          ar: "امرأة مبتسمة تضع شريحة برتقال على إحدى عينيها وتمسك سيروم فيتامين C بتركيز 10% من Vacation بيدها الأخرى",
        },
        width: 1200,
        height: 800,
      },
    },
  },
  {
    slug: "soralone",
    name: "Soralone",
    logo: logo("soralone.webp"),
    page: {
      headline: {
        en: { lead: "Repair first,", accent: "healthy skin follows" },
        ar: { lead: "الإصلاح أولاً،", accent: "ثم بشرة صحية" },
      },
      intro: {
        en: "Dermatology-led care for skin that needs more. Targeted formulas developed to restore, soothe and support healthier skin across everyday and specialised concerns.",
        ar: "عناية يقودها طب الجلد للبشرة التي تحتاج إلى المزيد. تركيبات موجّهة طُوّرت لترميم البشرة وتهدئتها ودعم صحتها في المشكلات اليومية والمتخصصة.",
      },
      accentColor: "#0e3a52",
      tagline: {
        en: "Calm, repaired skin, every single day.",
        ar: "بشرة هادئة ومُرمَّمة، كل يوم.",
      },
      hero: {
        image: logo("soralone-hero.webp"),
        alt: {
          en: "Smiling woman holding a Soralone Cica cream gel tube and the Soralone Cica Nano Spray",
          ar: "امرأة مبتسمة تمسك أنبوب كريم جل Soralone Cica وبخاخ Soralone Cica Nano Spray",
        },
        width: 1200,
        height: 800,
      },
    },
  },
  { slug: "kolagra", name: "Kolagra", logo: logo("kolagra.webp") },
];

export const brandHref = (slug: string) => `/brands/${slug}`;

export const findBrand = (slug: string | undefined) => BRANDS.find((b) => b.slug === slug);
