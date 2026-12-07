import { useParams } from "react-router";
import { ArrowLeft, Sparkle } from "lucide-react";
import type { Brand } from "@/types";
import { findBrand, type BrandPageContent } from "@/config/brands";
import { ProductGrid, ProductGridSkeleton } from "@/features/catalog/components/ProductGrid";
import { useProducts } from "@/features/catalog/hooks/useProducts";
import { Link } from "@/i18n/navigation";
import { useDir } from "@/i18n/useLang";
import { useT } from "@/i18n/useT";
import { cn } from "@/lib/cn";
import { useBrandStore } from "@/store/brandStore";
import NotFoundPage from "./NotFoundPage";

/**
 * Brand landing page: hero, the brand's story, then every product from the
 * brand. Copy, colour and status come from the dashboard; brands with designed
 * editorial art (config) keep their photographic hero.
 */
export default function BrandPage() {
  const { slug } = useParams();
  const brand = useBrandStore((s) => s.brands.find((b) => b.slug === slug && b.active));
  if (!brand) return <NotFoundPage />;
  const designed = findBrand(slug)?.page;
  return <BrandLayout key={brand.id} brand={brand} designed={designed} />;
}

function BrandLayout({ brand, designed }: { brand: Brand; designed?: BrandPageContent }) {
  const { m, l, fmt } = useT();
  const { data, loading } = useProducts({ brands: [brand.name], sort: "best-selling", pageSize: 60 });
  const productsId = `${brand.slug}-products`;
  const tagline = l(brand.tagline);
  const story = l(brand.story);

  return (
    <>
      {designed ? (
        <DesignedHero brand={brand} page={designed} />
      ) : (
        <section className="relative isolate overflow-hidden bg-cream-100">
          <div
            aria-hidden
            className="absolute -end-24 -top-24 -z-10 size-[420px] rounded-full opacity-[0.12] blur-3xl"
            style={{ backgroundColor: brand.accentColor }}
          />
          <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-4 py-14 sm:px-8 sm:py-20 lg:flex-row lg:items-end lg:justify-between lg:px-12">
            <div className="max-w-2xl">
              <Link
                to="/brands"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-taupe-600 hover:text-cocoa-900"
              >
                <ArrowLeft className="size-3.5 rtl:-scale-x-100" aria-hidden />
                {m.brandPage.allBrands}
              </Link>
              {brand.logoUrl ? (
                <img
                  src={brand.logoUrl}
                  alt={brand.name}
                  width={195}
                  height={103}
                  className="-my-4 mt-2 -ms-[18px] w-[150px] mix-blend-multiply lg:w-[180px]"
                />
              ) : (
                <h1
                  dir="ltr"
                  className="mt-6 text-[clamp(2.5rem,6vw,4.5rem)] leading-none font-semibold tracking-[-0.04em] rtl:text-end"
                  style={{ color: brand.accentColor }}
                >
                  {brand.name}
                </h1>
              )}
              {tagline && (
                <p className="mt-5 text-[clamp(1.4rem,3vw,2.4rem)] leading-[1.12] font-semibold tracking-[-0.02em] text-balance">
                  {tagline}
                </p>
              )}
              {story && (
                <p className="mt-5 max-w-[560px] text-[15px] leading-[1.75] text-taupe-600">{story}</p>
              )}
            </div>
            {brand.origin && (
              <span className="inline-flex h-9 items-center gap-2 self-start rounded-full bg-white px-4 text-[13px] font-medium text-cocoa-900 ring-1 ring-cream-200 lg:self-end">
                <span className="size-2 rounded-full" style={{ backgroundColor: brand.accentColor }} />
                {fmt(m.brandPage.origin, { origin: brand.origin })}
              </span>
            )}
          </div>
        </section>
      )}

      <section
        id={productsId}
        aria-label={fmt(m.brandPage.products, { brand: brand.name })}
        className="scroll-mt-28 px-4 pt-12 pb-16 sm:pt-16 lg:px-6"
      >
        {loading && !data ? (
          <ProductGridSkeleton count={4} columns={4} />
        ) : (
          <ProductGrid products={data?.items ?? []} columns={4} />
        )}
      </section>

      <BrandMarquee brand={brand.name} tagline={tagline || brand.name} color={brand.accentColor} />
    </>
  );
}

/** Editorial hero for brands with designed photography: copy left, photo bleeding off the edge. */
function DesignedHero({ brand, page }: { brand: Brand; page: BrandPageContent }) {
  const { l } = useT();
  const headline = l(page.headline);
  return (
    <section className="relative isolate overflow-hidden bg-cream-100">
      <div className="flex flex-col-reverse lg:grid lg:h-[max(340px,28.6vw)] lg:grid-cols-[minmax(0,51.5fr)_minmax(0,48.5fr)]">
        <div className="flex flex-col justify-center px-4 pt-4 pb-5 sm:px-8 sm:pt-6 sm:pb-8 lg:px-0 lg:py-10 lg:ps-12 lg:pe-10 xl:ps-[4.3vw]">
          {/* The logo canvas carries ~14% side / ~30% top-bottom padding; trim it so the mark aligns with the text. */}
          <img
            src={brand.logoUrl}
            alt={brand.name}
            width={195}
            height={103}
            className="-my-4 -ms-[18px] w-[128px] mix-blend-multiply sm:-my-5 sm:-ms-[21px] sm:w-[150px] lg:-my-7 lg:-ms-[27px] lg:w-[196px]"
          />
          <h1 className="mt-1 text-[clamp(1.3rem,5.4vw,2rem)] leading-[1.15] font-semibold tracking-[-0.01em] lg:mt-4 lg:max-w-[12.5em] lg:text-[clamp(2rem,3.5vw,3.6rem)] lg:leading-[1.1]">
            {headline.lead}{" "}
            <em className="font-medium rtl:not-italic" style={{ color: brand.accentColor }}>
              {headline.accent}
            </em>
          </h1>
          <p className="mt-5 hidden max-w-[500px] text-[15px] leading-[1.75] text-taupe-600 md:block xl:text-base">
            {l(brand.story)}
          </p>
        </div>
        {/* Studio shot on white: multiply blends its backdrop into the cream hero. */}
        <div className="relative aspect-[2.35/1] sm:aspect-[2.6/1] lg:aspect-auto">
          <img
            src={page.hero.image}
            alt={l(page.hero.alt)}
            width={page.hero.width}
            height={page.hero.height}
            className="absolute inset-0 size-full object-cover object-[50%_14%] mix-blend-multiply lg:object-[45%_30%]"
          />
        </div>
      </div>
    </section>
  );
}

/** Repeats per half; enough to overfill ultra-wide screens. */
const MARQUEE_REPEATS = 6;

function MarqueeRun({ hidden, brand, tagline }: { hidden?: boolean; brand: string; tagline: string }) {
  const dir = useDir();
  return (
    <div aria-hidden className={cn("flex shrink-0 items-center", hidden && "motion-reduce:hidden")}>
      {Array.from({ length: MARQUEE_REPEATS }, (_, i) => (
        <span key={i} className="flex shrink-0 items-center">
          {/* The track is LTR for the loop; each phrase follows the page direction. */}
          <span dir={dir} className="flex items-center gap-6 px-5 whitespace-nowrap sm:gap-8 sm:px-7">
            <span>{tagline}</span>
            <em className="font-medium rtl:not-italic" dir="ltr">
              {brand}.
            </em>
          </span>
          <Sparkle className="size-3 shrink-0 fill-current" strokeWidth={0} />
        </span>
      ))}
    </div>
  );
}

/**
 * Closing brand band. `-mb-24` cancels the footer's `pt-24` spacer so the band
 * meets the footer's dark block with no gap.
 */
function BrandMarquee({ brand, tagline, color }: { brand: string; tagline: string; color: string }) {
  return (
    <section
      dir="ltr"
      aria-label={`${tagline} ${brand}.`}
      className="-mb-24 w-full overflow-hidden text-white"
      style={{ backgroundColor: color }}
    >
      <div
        className="flex w-max animate-marquee py-5 text-[clamp(1.05rem,1.8vw,1.5rem)] font-semibold tracking-[-0.01em] motion-reduce:animate-none sm:py-6"
        style={{ animationDuration: "45s" }}
      >
        <MarqueeRun brand={brand} tagline={tagline} />
        <MarqueeRun hidden brand={brand} tagline={tagline} />
      </div>
    </section>
  );
}
