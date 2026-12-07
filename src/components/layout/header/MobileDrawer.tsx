import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { ArrowRight, ChevronLeft, ChevronRight, Flame, Minus, Plus, X } from "lucide-react";
import type { CollectionId } from "@/types";
import { LocaleFlag } from "@/components/ui/LocaleFlag";
import { useLocale } from "@/store/localeStore";
import { BRANDS_NAV, HEADER_NAV, MEGA_MENUS, type MenuId } from "@/config/navigation";
import { useActiveBrands } from "@/store/brandStore";
import { useProducts } from "@/features/catalog/hooks/useProducts";
import { BrandCard, BrandsPromo, MiniProduct } from "./MegaPanel";
import { cn } from "@/lib/cn";
import {
  DRAWER_DURATION_MS,
  drawerOverlayTransition,
  drawerPanelTransition,
} from "@/lib/drawerMotion";
import { LocaleOptions } from "./LocaleOptions";
import logoSrc from "@/imports/Veron_-Logo.png";
import { useT } from "@/i18n/useT";
import { useCollectionLabel } from "@/store/contentStore";
import { currencySymbol } from "@/lib/money";
import { LanguageSwitch } from "../LanguageSwitch";

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
  activeId?: string;
}

const rowClass =
  "flex w-full items-center justify-between border-b border-cream-200 py-4 text-start text-lg font-medium tracking-tight";

function Row({
  to,
  onClick,
  children,
  active,
}: {
  to?: string;
  onClick: () => void;
  children: ReactNode;
  active?: boolean;
}) {
  const content = (
    <>
      <span className={cn(active && "underline decoration-1 underline-offset-[6px]")}>
        {children}
      </span>
      <ChevronRight className="size-4 text-taupe-500" strokeWidth={1.75} aria-hidden />
    </>
  );
  return to ? (
    <Link to={to} onClick={onClick} className={rowClass} aria-current={active ? "page" : undefined}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={rowClass}>
      {content}
    </button>
  );
}

export function MobileDrawer({ open, onClose, activeId }: MobileDrawerProps) {
  const [localeOpen, setLocaleOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const locale = useLocale();
  const { m, fmt, l, lang } = useT();

  useEffect(() => {
    // SlidingMenu resets itself to the main list after the drawer closes.
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const footer = (
    <div className="mt-auto border-t border-cream-200 pt-4">
      <div className="mb-4 flex items-center justify-between">
        <span className="text-[13px] text-taupe-500">{m.lang.name}</span>
        <LanguageSwitch className="-me-2.5" />
      </div>
      <button
        type="button"
        onClick={() => setLocaleOpen((o) => !o)}
        aria-expanded={localeOpen}
        className="flex w-full items-center justify-between gap-3"
      >
        <span className="flex items-center gap-2.5 text-[15px] font-medium">
          <LocaleFlag locale={locale} />
          {m.region[locale.code as "US" | "EGY"]}
        </span>
        <ChevronRight
          className={cn(
            "size-4 text-taupe-500 transition-transform",
            localeOpen && "rotate-90 rtl:-rotate-90",
          )}
          strokeWidth={1.75}
        />
      </button>
      <p className="mt-2 text-[13px] leading-snug text-taupe-500">
        {locale.currency} {currencySymbol(locale, lang)}
      </p>
      {localeOpen && (
        <div className="mt-3">
          <LocaleOptions onSelect={() => setLocaleOpen(false)} />
          <p className="mt-3 text-xs leading-snug text-taupe-500">
            {fmt(m.region.note, {
              currency: locale.currency,
              symbol: currencySymbol(locale, lang),
            })}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="lg:hidden" inert={!open}>
      <div
        onClick={onClose}
        aria-hidden
        className={cn(
          "fixed inset-0 z-[90] h-screen w-screen bg-cocoa-900/40",
          drawerOverlayTransition,
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={m.header.menu}
        aria-hidden={!open}
        className={cn(
          "fixed top-0 start-0 z-[100] h-screen w-[85vw] max-w-[380px] bg-white",
          drawerPanelTransition,
          open ? "visible translate-x-0" : "invisible -translate-x-full rtl:translate-x-full",
        )}
      >
        {/* Sliding sub-menus with accordion sections (mirrored in Arabic). */}
        <div className="flex h-full flex-col">
          <div className="px-6 pt-6">
            <div className="flex items-center justify-between">
              <img src={logoSrc} alt="Veroné" width={2172} height={724} className="h-6 w-auto" />
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label={m.header.closeMenu}
                className="grid size-6 place-items-center rounded-full hover:bg-cream-100"
              >
                <X className="size-5" strokeWidth={1.75} />
              </button>
            </div>
          </div>
          <SlidingMenu open={open} activeId={activeId} onNavigate={onClose} footer={footer} />
        </div>
      </aside>
    </div>
  );
}

const SLIDE =
  "transition-[translate,opacity] duration-400 ease-(--ease-out-soft) motion-reduce:transition-none";

/**
 * Mobile menu: the main list, plus a sub-menu per collection (and Brands)
 * that slides in from the right and back out to the right via its back row.
 */
function SlidingMenu({
  open,
  activeId,
  onNavigate,
  footer,
}: {
  open: boolean;
  activeId?: string;
  onNavigate: () => void;
  footer: ReactNode;
}) {
  const { m, l } = useT();
  const collectionLabel = useCollectionLabel();
  const [sub, setSub] = useState<MenuId | null>(null);
  // Keep the last sub-menu rendered while it slides back out.
  const [shown, setShown] = useState<MenuId | null>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const openers = useRef(new Map<MenuId, HTMLButtonElement>());

  useEffect(() => {
    if (sub) {
      setShown(sub);
      requestAnimationFrame(() => backRef.current?.focus({ preventScroll: true }));
    }
  }, [sub]);
  useEffect(() => {
    if (open) return;
    // Back to the main list once the drawer has slid away.
    const t = setTimeout(() => {
      setSub(null);
      setShown(null);
    }, DRAWER_DURATION_MS);
    return () => clearTimeout(t);
  }, [open]);

  // After going back, return focus to the row that opened the sub-menu (once the list is interactive again).
  const returnTo = useRef<MenuId | null>(null);
  useEffect(() => {
    if (sub || !returnTo.current) return;
    openers.current.get(returnTo.current)?.focus({ preventScroll: true });
    returnTo.current = null;
  }, [sub]);
  const back = () => {
    returnTo.current = sub;
    setSub(null);
  };

  const items: { id: string; label: string; to: string; menu?: MenuId; badge?: string }[] =
    HEADER_NAV.map((item) => ({
      id: item.id,
      label: l(item.megaMenu ? collectionLabel(item.megaMenu) : item.label),
      to: item.to,
      menu: item.megaMenu,
      badge: item.badge && l(item.badge),
    }));
  items.splice(items.findIndex((i) => i.id === "sun-sets") + 1, 0, {
    id: BRANDS_NAV.id,
    label: l(BRANDS_NAV.label),
    to: BRANDS_NAV.to,
    menu: "brands",
  });

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      {/* Main list */}
      <div
        inert={!!sub}
        className={cn(
          "scrollbar-visible absolute inset-0 flex flex-col overflow-y-auto px-6 pb-6",
          SLIDE,
          sub ? "-translate-x-1/4 opacity-0 rtl:translate-x-1/4" : "translate-x-0 opacity-100",
        )}
      >
        <nav aria-label={m.header.primaryNav} className="mt-6">
          {items.map((item) =>
            item.menu ? (
              <button
                key={item.id}
                ref={(el) => {
                  if (el) openers.current.set(item.menu!, el);
                }}
                type="button"
                onClick={() => setSub(item.menu!)}
                aria-expanded={sub === item.menu}
                className={rowClass}
              >
                <span
                  className={cn(
                    activeId === item.id && "underline decoration-1 underline-offset-[6px]",
                  )}
                >
                  {item.label}
                </span>
                <ChevronRight className="size-4 text-taupe-500" strokeWidth={1.75} aria-hidden />
              </button>
            ) : (
              <Row key={item.id} to={item.to} onClick={onNavigate} active={activeId === item.id}>
                <span
                  className={cn(
                    "inline-flex items-center gap-2",
                    item.id === "sale" && "text-sale",
                  )}
                >
                  {item.label}
                  {item.badge && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-sale px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white no-underline">
                      {item.badge}
                      <Flame className="size-2.5 fill-current" strokeWidth={1.5} aria-hidden />
                    </span>
                  )}
                </span>
              </Row>
            ),
          )}
        </nav>
        {footer}
      </div>

      {/* Sub-menu, sliding in from the right */}
      <div
        inert={!sub}
        aria-hidden={!sub}
        className={cn(
          "scrollbar-visible absolute inset-0 overflow-y-auto bg-white px-6 pb-8",
          SLIDE,
          sub ? "translate-x-0" : "translate-x-full rtl:-translate-x-full",
        )}
      >
        {shown && (
          <>
            <button
              ref={backRef}
              type="button"
              onClick={back}
              aria-label={m.header.menuBack}
              className="-ms-1 mt-5 flex items-center gap-1.5 py-1 text-[14px] text-taupe-600 transition-colors hover:text-cocoa-900"
            >
              <ChevronLeft className="size-4" strokeWidth={1.75} aria-hidden />
              {shown === "brands" ? l(BRANDS_NAV.label) : l(collectionLabel(shown))}
            </button>
            {shown === "brands" ? (
              <BrandsSubMenu onNavigate={onNavigate} />
            ) : (
              <CollectionSubMenu key={shown} collection={shown} onNavigate={onNavigate} />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function CollectionSubMenu({
  collection,
  onNavigate,
}: {
  collection: CollectionId;
  onNavigate: () => void;
}) {
  const { m, fmt, l } = useT();
  const menu = MEGA_MENUS[collection];
  const label = l(useCollectionLabel()(collection));
  // All sections start closed; several can be open at once.
  const [openSections, setOpenSections] = useState(() => new Set<string>());
  const toggle = (key: string) =>
    setOpenSections((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const { data } = useProducts({
    collection,
    category: menu.bestSellers?.category,
    sort: "best-selling",
    pageSize: 2,
  });

  return (
    <div>
      <Link
        to={`/shop?collection=${collection}`}
        onClick={onNavigate}
        className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-medium underline underline-offset-4"
      >
        {fmt(m.common.shopAll, { label })}
        <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
      </Link>

      <div className="mt-3">
        {menu.columns.map((column) => {
          const key = column.title.en;
          const expanded = openSections.has(key);
          const panelId = `mobile-sub-${collection}-${key.replace(/\W+/g, "-").toLowerCase()}`;
          return (
            <div key={key}>
              <button
                type="button"
                onClick={() => toggle(key)}
                aria-expanded={expanded}
                aria-controls={panelId}
                className="flex w-full items-center justify-between py-3.5 text-start text-[17px] font-semibold tracking-tight"
              >
                {l(column.title)}
                {expanded ? (
                  <Minus className="size-4" strokeWidth={2} aria-hidden />
                ) : (
                  <Plus className="size-4" strokeWidth={2} aria-hidden />
                )}
              </button>
              <div
                id={panelId}
                inert={!expanded}
                className={cn(
                  "grid transition-[grid-template-rows] duration-300 ease-(--ease-out-soft) motion-reduce:transition-none",
                  expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                )}
              >
                <ul className="flex min-h-0 flex-col gap-3 overflow-hidden">
                  {column.links.map((link, i) => (
                    <li key={link.to} className={cn(i === column.links.length - 1 && "pb-3")}>
                      <Link
                        to={link.to}
                        onClick={onNavigate}
                        className="text-[15px] tracking-tight text-taupe-700 transition-colors hover:text-cocoa-900"
                      >
                        {l(link.label)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-6 text-[17px] font-semibold tracking-tight">{m.header.menuBestsellingNow}</p>
      {/* Exactly two tiles, sharing the menu width (no sideways scroll). */}
      <ul className="mt-4 grid grid-cols-2 gap-3">
        {(data?.items ?? [null, null]).map((product, i) => (
          <li key={product?.id ?? i} className="min-w-0">
            {product ? (
              <MiniProduct product={product} onNavigate={onNavigate} />
            ) : (
              <div className="aspect-square animate-pulse rounded-2xl bg-cream-100" />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function BrandsSubMenu({ onNavigate }: { onNavigate: () => void }) {
  const { m, fmt } = useT();
  const brands = useActiveBrands();
  return (
    <div>
      <p className="mt-5 text-[11px] font-medium tracking-[0.18em] text-taupe-500 uppercase">
        {fmt(m.header.menuOurBrands, { count: brands.length })}
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-3">
        {brands.map((brand) => (
          <li key={brand.slug}>
            <BrandCard brand={brand} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
      <BrandsPromo className="mt-6 min-h-[200px]" onNavigate={onNavigate} />
    </div>
  );
}
