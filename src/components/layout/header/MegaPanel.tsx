import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "@/i18n/navigation";
import { ArrowRight } from "lucide-react";
import type { CollectionId, Product } from "@/types";
import { BRANDS_NAV, MEGA_MENUS, type MegaMenuConfig, type MenuId } from "@/config/navigation";
import { useCollectionLabel } from "@/store/contentStore";
import { brandHref } from "@/config/brands";
import type { Brand } from "@/types";
import { useActiveBrands } from "@/store/brandStore";
import { Price } from "@/components/ui/Price";
import { Skeleton } from "@/components/ui/Skeleton";
import { useProducts } from "@/features/catalog/hooks/useProducts";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/useT";

interface MegaPanelProps {
  /** Menu that is open, or `null` when closed. */
  open: MenuId | null;
  /** DOM id for a menu's content (matches the nav links' `aria-controls`). */
  idFor: (menu: MenuId) => string;
  onNavigate: () => void;
}

/**
 * Entrance timing, replayed identically for every menu (first hover or switching tabs):
 * the panel opens, then each column's title and links drop in top to bottom, column
 * after column, and finally the visual — image, or best sellers one after another.
 */
const DROP_MS = 220;
const COLUMN_STEP_MS = 90;
const LINK_STEP_MS = 28;
const PRODUCT_STEP_MS = 140;

const ENTER = "animate-menu-in motion-reduce:animate-none";
const at = (ms: number) => ({ animationDelay: `${Math.round(ms)}ms` });

/**
 * Desktop mega-menu (both languages; layout uses logical start/end so Arabic mirrors). One shared panel drops open smoothly (height
 * 0 → auto) and its content plays the entrance sequence above.
 */
export function MegaPanel({ open, idFor, onNavigate }: MegaPanelProps) {
  // Keep the last menu rendered while the panel collapses.
  const [shown, setShown] = useState<MenuId | null>(open);
  useEffect(() => {
    if (open) setShown(open);
  }, [open]);

  const isOpen = open !== null;

  return (
    <div
      inert={!isOpen}
      aria-hidden={!isOpen}
      className={cn(
        "absolute inset-x-0 top-full grid overflow-hidden rounded-b-3xl transition-[grid-template-rows,box-shadow] duration-300 ease-(--ease-out-soft) motion-reduce:transition-none",
        isOpen ? "shadow-[0_24px_48px_-24px_rgb(44_26_25/0.35)]" : "shadow-none",
      )}
      style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
    >
      <div className="min-h-0">
        <div
          className={cn(
            "border-t border-cream-200 bg-white transition-opacity duration-200",
            isOpen ? "opacity-100" : "opacity-0",
          )}
        >
          {/* Keyed by menu so each tab remounts and replays the same sequence. */}
          {shown === "brands" ? (
            <BrandsContent key="brands" id={idFor("brands")} onNavigate={onNavigate} />
          ) : (
            shown && (
              <MenuContent
                key={shown}
                id={idFor(shown)}
                menu={MEGA_MENUS[shown]}
                onNavigate={onNavigate}
              />
            )
          )}
        </div>
      </div>
    </div>
  );
}

/** Start time of column `i`, accounting for the links cascading in earlier columns. */
function columnStarts(columns: { links: unknown[] }[]) {
  return columns.map((_, i) => DROP_MS + i * COLUMN_STEP_MS);
}

function MenuColumnList({
  title,
  links,
  start,
  onNavigate,
}: {
  title: string;
  links: { label: string; to: string }[];
  start: number;
  onNavigate: () => void;
}) {
  return (
    <>
      <p
        className={cn("text-xs font-medium tracking-[0.18em] text-taupe-500 uppercase", ENTER)}
        style={at(start)}
      >
        {title}
      </p>
      <ul className="flex flex-col gap-2.5">
        {links.map((link, j) => (
          <li key={link.to} className={ENTER} style={at(start + (j + 1) * LINK_STEP_MS)}>
            <Link
              to={link.to}
              onClick={onNavigate}
              className="text-[15px] tracking-tight text-cocoa-700 transition-colors hover:text-cocoa-900 hover:underline hover:underline-offset-4"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function MenuContent({
  id,
  menu,
  onNavigate,
}: {
  id: string;
  menu: MegaMenuConfig;
  onNavigate: () => void;
}) {
  const { l } = useT();
  const starts = columnStarts(menu.columns);
  // The visual follows once the longest column has finished cascading.
  const longest = Math.max(...menu.columns.map((c) => c.links.length));
  const visualStart = starts[starts.length - 1] + Math.min(longest, 5) * LINK_STEP_MS + 60;

  return (
    <div
      id={id}
      className="mx-auto grid max-w-[1320px] grid-cols-[minmax(0,1fr)_440px] gap-10 px-8 py-8 xl:gap-14"
    >
      <div
        className="grid"
        style={{ gridTemplateColumns: `repeat(${menu.columns.length}, minmax(0, 1fr))` }}
      >
        {menu.columns.map((column, i) => (
          <div
            key={column.title.en}
            className="flex flex-col gap-3.5 border-s border-cream-200 px-8 first:border-s-0 first:ps-0"
          >
            <MenuColumnList
              title={l(column.title)}
              links={column.links.map((link) => ({ label: l(link.label), to: link.to }))}
              start={starts[i]}
              onNavigate={onNavigate}
            />
          </div>
        ))}
      </div>

      {menu.feature ? (
        <Link
          to={`/shop?collection=${menu.collection}`}
          onClick={onNavigate}
          aria-label={l(menu.feature.alt)}
          className={cn("group block h-[380px] overflow-hidden rounded-2xl bg-cream-100", ENTER)}
          style={at(visualStart)}
        >
          <img
            src={menu.feature.image}
            alt=""
            width={900}
            height={1125}
            className="size-full object-cover object-[50%_22%] transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        </Link>
      ) : (
        <BestSellers
          collection={menu.collection}
          category={menu.bestSellers?.category}
          start={visualStart}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}

const CARD_STEP_MS = 60;

/** Brands menu: logo cards (each opens its brand page) beside a cocoa promo card. */
function BrandsContent({ id, onNavigate }: { id: string; onNavigate: () => void }) {
  const { m, fmt } = useT();
  const brands = useActiveBrands();
  const count = brands.length;
  const promoStart = DROP_MS + (count + 1) * CARD_STEP_MS + 60;

  return (
    <div
      id={id}
      className="mx-auto grid max-w-[1320px] grid-cols-[minmax(0,1fr)_380px] gap-10 px-8 py-8 xl:gap-14"
    >
      <div>
        <p
          className={cn("text-xs font-medium tracking-[0.18em] text-taupe-500 uppercase", ENTER)}
          style={at(DROP_MS)}
        >
          {fmt(m.header.menuOurBrands, { count })}
        </p>
        {/* Fixed-size cards (logo canvas 195×103 at ~80%), wrapping onto new rows as brands grow. */}
        <ul className="mt-4 grid grid-cols-[repeat(auto-fill,154px)] gap-3">
          {brands.map((brand, i) => (
            <li key={brand.slug} className={ENTER} style={at(DROP_MS + (i + 1) * CARD_STEP_MS)}>
              <BrandCard brand={brand} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
      </div>

      <BrandsPromo className={ENTER} style={at(promoStart)} onNavigate={onNavigate} />
    </div>
  );
}

/** Clickable brand logo card (desktop Brands menu and the mobile Brands sub-menu). */
export function BrandCard({
  brand,
  onNavigate,
}: {
  brand: Pick<Brand, "slug" | "name" | "logoUrl">;
  onNavigate: () => void;
}) {
  const { m, fmt } = useT();
  return (
    <Link
      to={brandHref(brand.slug)}
      onClick={onNavigate}
      aria-label={fmt(m.header.menuBrandCard, { name: brand.name })}
      className="group grid aspect-[3/2] place-items-center overflow-hidden rounded-xl bg-cream-100 ring-1 ring-cream-200/70 transition-[background-color,box-shadow] duration-300 hover:bg-cream-200/70 hover:shadow-[0_10px_24px_-16px_rgb(44_26_25/0.45)]"
    >
      {brand.logoUrl ? (
        <img
          src={brand.logoUrl}
          alt=""
          width={195}
          height={103}
          className="w-full transition-transform duration-500 ease-(--ease-out-soft) group-hover:scale-[1.06] motion-reduce:transition-none"
        />
      ) : (
        <span dir="ltr" className="px-3 text-center text-[17px] font-semibold tracking-[-0.02em] text-cocoa-900">
          {brand.name}
        </span>
      )}
    </Link>
  );
}

/** Cocoa "One lab standard, N brands of care." card with the All brands pill. */
export function BrandsPromo({
  className,
  style,
  onNavigate,
}: {
  className?: string;
  style?: CSSProperties;
  onNavigate: () => void;
}) {
  const { m, fmt } = useT();
  const count = useActiveBrands().length;
  return (
    <div
      className={cn(
        "flex min-h-[236px] flex-col justify-between gap-8 rounded-2xl bg-cocoa-900 p-7 text-cream-50",
        className,
      )}
      style={style}
    >
      <p className="text-[26px] leading-[1.15] font-semibold tracking-[-0.02em] text-balance">
        {m.header.menuBrandsLead}{" "}
        <em className="font-medium text-sand-400">{fmt(m.header.menuBrandsAccent, { count })}</em>{" "}
        {m.header.menuBrandsTail}
      </p>
      <Link
        to={BRANDS_NAV.to}
        onClick={onNavigate}
        className="group flex h-12 items-center gap-3 rounded-full bg-white ps-1.5 pe-5 text-cocoa-900 transition-colors hover:bg-cream-100"
      >
        <span className="grid size-9 place-items-center rounded-full bg-cocoa-900 text-cream-50">
          <ArrowRight
            className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
            strokeWidth={1.75}
            aria-hidden
          />
        </span>
        <span className="text-[12px] font-semibold tracking-[0.16em] uppercase">
          {m.header.menuAllBrands}
        </span>
      </Link>
    </div>
  );
}

function BestSellers({
  collection,
  category,
  start,
  onNavigate,
}: {
  collection: CollectionId;
  category?: string;
  /** When the header appears; tiles follow one after another. */
  start: number;
  onNavigate: () => void;
}) {
  const { m, fmt, l } = useT();
  const { data } = useProducts({ collection, category, sort: "best-selling", pageSize: 2 });
  const label = l(useCollectionLabel()(collection));

  return (
    <div>
      <div className={cn("flex items-baseline justify-between gap-4", ENTER)} style={at(start)}>
        <p className="text-xs font-medium tracking-[0.18em] text-taupe-500 uppercase">
          {m.header.menuBestSellers}
        </p>
        <Link
          to={`/shop?collection=${collection}&sort=best-selling`}
          onClick={onNavigate}
          className="group inline-flex items-center gap-1 text-[13px] font-medium underline-offset-4 hover:underline"
        >
          {fmt(m.common.shopAll, { label })}
          <ArrowRight
            className="size-3.5 transition-transform group-hover:translate-x-0.5"
            strokeWidth={1.75}
            aria-hidden
          />
        </Link>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-4">
        {data
          ? data.items.map((product, i) => (
              <li key={product.id} className={ENTER} style={at(start + (i + 1) * PRODUCT_STEP_MS)}>
                <MiniProduct product={product} onNavigate={onNavigate} />
              </li>
            ))
          : [0, 1].map((i) => (
              <li key={i}>
                <Skeleton className="aspect-square rounded-2xl" />
                <Skeleton className="mx-auto mt-3 h-3 w-16" />
                <Skeleton className="mx-auto mt-2 h-4 w-28" />
              </li>
            ))}
      </ul>
    </div>
  );
}

/** Compact best-seller tile in the product card's style (gradient tile, centred details). */
export function MiniProduct({ product, onNavigate }: { product: Product; onNavigate: () => void }) {
  const image = product.images[0];
  return (
    <Link to={`/product/${product.slug}`} onClick={onNavigate} className="group block text-center">
      <span className="relative block aspect-square overflow-hidden rounded-2xl bg-gradient-to-b from-white via-cream-50 to-cream-200 ring-1 ring-cream-200/80">
        <img
          src={image?.url}
          alt=""
          className="absolute inset-0 size-full object-contain mix-blend-multiply transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
        />
      </span>
      <span className="mt-3 block text-[10px] font-semibold tracking-[0.2em] text-taupe-500 uppercase">
        {product.brand}
      </span>
      <span className="mt-1 line-clamp-2 block text-[14px] leading-snug font-medium tracking-tight group-hover:text-cocoa-700">
        {product.name}
      </span>
      <Price prices={product.prices} tone="sale" className="mt-1.5" />
    </Link>
  );
}
