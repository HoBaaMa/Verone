import { Link } from "@/i18n/navigation";
import { brandHref } from "@/config/brands";
import { useActiveBrands } from "@/store/brandStore";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/useT";

/** Copies of the brand list per half — enough to overfill ultra-wide screens. */
const COPIES_PER_HALF = 4;

function Sequence({ hidden }: { hidden?: boolean }) {
  const { m, fmt } = useT();
  const brands = useActiveBrands().filter((b) => b.logoUrl);
  return (
    <ul
      aria-hidden={hidden || undefined}
      className={cn(
        "flex shrink-0 items-center gap-6 pe-6 sm:gap-10 sm:pe-10",
        hidden && "motion-reduce:hidden",
      )}
    >
      {brands.map((brand) => (
        <li key={brand.slug} className="shrink-0">
          <Link
            to={brandHref(brand.slug)}
            tabIndex={hidden ? -1 : undefined}
            aria-label={hidden ? undefined : fmt(m.header.menuBrandCard, { name: brand.name })}
            className="block rounded-xl opacity-75 transition-opacity duration-300 hover:opacity-100 focus-visible:opacity-100"
          >
            {/* Logos share a 195×103 canvas, so every mark lands at the same visual size. */}
            <img
              src={brand.logoUrl}
              alt=""
              width={195}
              height={103}
              loading="lazy"
              draggable={false}
              className="h-16 w-auto select-none sm:h-20"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * Continuous right-to-left strip of our brand logos; each logo opens its brand page.
 * The track holds two identical halves so the -50% keyframe loops seamlessly.
 * Hovering (or focusing a logo) pauses the loop; reduced motion shows one static row.
 */
export function PressMarquee() {
  const { m } = useT();
  const half = Array.from({ length: COPIES_PER_HALF * 2 }, (_, i) => i);

  return (
    <section
      dir="ltr"
      aria-label={m.home.press}
      className="w-full overflow-hidden border-b border-cream-200 bg-white py-2 motion-reduce:overflow-x-auto sm:py-3"
    >
      <div
        className="flex w-max animate-marquee hover:[animation-play-state:paused] has-[:focus-visible]:[animation-play-state:paused] motion-reduce:animate-none"
        style={{ animationDuration: "40s" }}
      >
        {half.map((i) => (
          <Sequence key={i} hidden={i > 0} />
        ))}
      </div>
    </section>
  );
}
