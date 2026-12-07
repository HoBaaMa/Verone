import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Brand } from "@/types";
import { brandHref } from "@/config/brands";
import { Link } from "@/i18n/navigation";
import { useT } from "@/i18n/useT";
import { cn } from "@/lib/cn";
import { useActiveBrands } from "@/store/brandStore";
import { useCatalogRecords } from "@/store/catalogStore";

/** Multi-brand directory: featured brand cards, origin filter and an A–Z index. */
export default function BrandsPage() {
  const { m, fmt } = useT();
  const t = m.brandsPage;
  const brands = useActiveBrands();
  const records = useCatalogRecords();
  const [origin, setOrigin] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of records) c[r.brand] = (c[r.brand] ?? 0) + 1;
    return c;
  }, [records]);
  const origins = useMemo(
    () => [...new Set(brands.map((b) => b.origin).filter(Boolean))].sort(),
    [brands],
  );
  const shown = origin ? brands.filter((b) => b.origin === origin) : brands;
  const featured = shown.filter((b) => b.featured);
  const groups = useMemo(() => {
    const map = new Map<string, Brand[]>();
    for (const b of shown) {
      const letter = /[a-z]/i.test(b.name[0]) ? b.name[0].toUpperCase() : "#";
      map.set(letter, [...(map.get(letter) ?? []), b]);
    }
    return [...map.entries()];
  }, [shown]);

  return (
    <div className="w-full px-4 pt-10 pb-8 sm:pt-14 lg:px-6">
      <div className="mx-auto max-w-[1320px]">
        <header className="flex flex-col gap-6 border-b border-cream-200 pb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.18em] text-taupe-500 uppercase">{t.eyebrow}</p>
            <h1 className="mt-3 text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.95] font-semibold tracking-[var(--tracking-display)]">
              {t.title}
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-taupe-600">{t.lead}</p>
          </div>
          {origins.length > 0 && (
            <div role="group" aria-label={t.originFilter} className="flex flex-wrap gap-2">
              {[null, ...origins].map((o) => (
                <button
                  key={o ?? "all"}
                  type="button"
                  aria-pressed={origin === o}
                  onClick={() => setOrigin(o)}
                  className={cn(
                    "h-10 rounded-full px-4 text-[13px] font-medium transition-colors",
                    origin === o
                      ? "bg-cocoa-900 text-white"
                      : "bg-cream-100 text-cocoa-900 hover:bg-cream-200",
                  )}
                >
                  {o ?? t.allOrigins}
                </button>
              ))}
            </div>
          )}
        </header>

        {shown.length === 0 && <p className="py-20 text-center text-taupe-600">{t.empty}</p>}

        {featured.length > 0 && (
          <section aria-labelledby="featured-brands" className="pt-12">
            <h2 id="featured-brands" className="text-[22px] font-semibold tracking-tight">
              {t.featured}
            </h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((b) => (
                <li key={b.id}>
                  <FeaturedCard brand={b} count={counts[b.name] ?? 0} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {groups.length > 0 && (
          <section aria-labelledby="brands-az" className="pt-16">
            <div className="flex items-baseline justify-between">
              <h2 id="brands-az" className="text-[22px] font-semibold tracking-tight">
                {t.az}
              </h2>
              <span className="text-[13px] tabular-nums text-taupe-500">
                {fmt(t.count, { n: shown.length })}
              </span>
            </div>
            <div className="mt-6 divide-y divide-cream-200 border-y border-cream-200">
              {groups.map(([letter, list]) => (
                <div key={letter} className="grid grid-cols-[56px_1fr] gap-4 py-6 sm:grid-cols-[96px_1fr]">
                  <span dir="ltr" className="text-[32px] leading-none font-semibold text-sand-400">
                    {letter}
                  </span>
                  <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                    {list.map((b) => (
                      <li key={b.id}>
                        <Link
                          to={brandHref(b.slug)}
                          className="group flex items-center justify-between gap-3 rounded-xl py-1.5"
                        >
                          <span className="flex items-center gap-3">
                            <span className="size-2.5 rounded-full" style={{ backgroundColor: b.accentColor }} />
                            <span dir="ltr" className="text-[17px] font-medium tracking-tight group-hover:underline group-hover:underline-offset-4">
                              {b.name}
                            </span>
                          </span>
                          <span className="text-[12.5px] tabular-nums text-taupe-500">
                            {b.origin} · {fmt(t.products, { n: counts[b.name] ?? 0 })}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function FeaturedCard({ brand, count }: { brand: Brand; count: number }) {
  const { m, l, fmt } = useT();
  return (
    <Link
      to={brandHref(brand.slug)}
      aria-label={fmt(m.brandsPage.explore, { brand: brand.name })}
      className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] bg-cream-100 ring-1 ring-cream-200/70 transition-shadow hover:shadow-[0_18px_40px_-24px_rgb(44_26_25/0.45)]"
    >
      <div className="relative grid aspect-[16/9] place-items-center" style={{ backgroundColor: `${brand.accentColor}14` }}>
        <span className="absolute inset-x-0 top-0 h-1.5" style={{ backgroundColor: brand.accentColor }} />
        {brand.logoUrl ? (
          <img
            src={brand.logoUrl}
            alt=""
            width={195}
            height={103}
            className="w-[58%] mix-blend-multiply transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <span dir="ltr" className="text-[34px] font-semibold tracking-[-0.03em]" style={{ color: brand.accentColor }}>
            {brand.name}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[17px] leading-snug font-semibold tracking-tight">{l(brand.tagline)}</p>
          <ArrowUpRight className="size-5 shrink-0 text-taupe-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" />
        </div>
        <p className="mt-auto text-[12.5px] tabular-nums text-taupe-600">
          {brand.origin} · {fmt(m.brandsPage.products, { n: count })}
        </p>
      </div>
    </Link>
  );
}
