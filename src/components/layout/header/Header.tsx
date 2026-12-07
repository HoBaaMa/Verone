import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useLocation } from "react-router";
import { Link } from "@/i18n/navigation";
import { ChevronDown, Flame, Menu, Search } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { BRANDS_NAV, getActiveNavId, HEADER_NAV, type MenuId } from "@/config/navigation";
import { cn } from "@/lib/cn";
import { Logo } from "../Logo";
import { HeaderActions, headerIconClass, iconButtonClass } from "./HeaderActions";
import { MegaPanel } from "./MegaPanel";
import { MobileDrawer } from "./MobileDrawer";
import { useUiStore } from "@/store/uiStore";
import { useT } from "@/i18n/useT";
import { useCollectionLabel } from "@/store/contentStore";

export function Header() {
  const { pathname, search } = useLocation();
  const { m, l } = useT();
  const collectionLabel = useCollectionLabel();
  const navItems: { id: string; label: string; to: string; menu?: MenuId; badge?: string }[] =
    HEADER_NAV.map((item) => ({
      id: item.id,
      label: l(item.megaMenu ? collectionLabel(item.megaMenu) : item.label),
      to: item.to,
      menu: item.megaMenu,
      badge: item.badge && l(item.badge),
    }));
  // Brands sits after the collection menus.
  navItems.splice(navItems.findIndex((item) => item.id === "sun-sets") + 1, 0, {
    id: BRANDS_NAV.id,
    label: l(BRANDS_NAV.label),
    to: BRANDS_NAV.to,
    menu: "brands",
  });
  const activeId = BRANDS_NAV.matches(pathname) ? BRANDS_NAV.id : getActiveNavId(pathname, search);
  const megaIdBase = useId();
  const megaId = (menu: MenuId) => `${megaIdBase}-${menu}`;
  /** Which collection's mega-menu is open, if any. */
  const [megaOpen, setMegaOpen] = useState<MenuId | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  const closeMega = useCallback(() => setMegaOpen(null), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const searchOpen = useUiStore((s) => s.isSearchDrawerOpen);
  const openSearchDrawer = useUiStore((s) => s.openSearchDrawer);
  const openSearch = useCallback(() => {
    setMegaOpen(null);
    openSearchDrawer();
  }, [openSearchDrawer]);

  useEffect(() => {
    setMegaOpen(null);
    setDrawerOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    if (!megaOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMegaOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [megaOpen]);

  return (
    <>
      <header
        ref={headerRef}
        onMouseLeave={closeMega}
        onBlur={(e) => !headerRef.current?.contains(e.relatedTarget as Node) && closeMega()}
        className="sticky top-0 z-50 rounded-b-3xl border-b border-cream-200 bg-white shadow-[0_12px_32px_-24px_rgb(44_26_25/0.35)]"
      >
        {/* Equal side columns keep the logo optically centred regardless of side widths. */}
        <Container
          className={cn(
            "grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-4 lg:h-[76px]",
            // Desktop: the nav column may grow to fit its links (long Arabic labels), so the logo
            // stays centred when there's room and only shifts aside when the links need it.
            "lg:grid-cols-[minmax(max-content,1fr)_auto_minmax(0,1fr)]",
            // The English nav (with Brands + arrows) needs the room next to the centred logo.
            "lg:gap-3 xl:gap-6",
          )}
        >
          {/* Left — mobile: menu + search; desktop: primary navigation */}
          <div className="flex min-w-0 items-center">
            <div className="-ms-2 flex items-center lg:hidden">
              <button
                type="button"
                className={iconButtonClass}
                onClick={() => setDrawerOpen(true)}
                aria-label={m.header.openMenu}
                aria-expanded={drawerOpen}
              >
                <Menu className={headerIconClass} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                className={iconButtonClass}
                onClick={openSearch}
                aria-label={m.common.search}
                aria-haspopup="dialog"
                aria-expanded={searchOpen}
              >
                <Search className={headerIconClass} strokeWidth={1.75} />
              </button>
            </div>

            <nav
              aria-label={m.header.primaryNav}
              className={cn(
                "hidden items-center gap-2.5 lg:flex xl:gap-4 2xl:gap-5",
                // Arabic labels run longer; tighter spacing keeps the logo close to centre.
                "rtl:xl:gap-3 rtl:2xl:gap-4",
              )}
            >
              {navItems.map((item) => {
                const menu = item.menu;
                const expanded = !!menu && megaOpen === menu;
                const highlighted = activeId === item.id || expanded;
                return (
                  <Link
                    key={item.id}
                    to={item.to}
                    onMouseEnter={() => setMegaOpen(menu ?? null)}
                    onFocus={() => setMegaOpen(menu ?? null)}
                    aria-current={activeId === item.id ? "page" : undefined}
                    {...(menu && { "aria-expanded": expanded, "aria-controls": megaId(menu) })}
                    className={cn(
                      "relative py-2 font-medium whitespace-nowrap underline-offset-[6px] transition-colors hover:underline",
                      "text-[12px] xl:text-[14px] rtl:xl:text-[13px]",
                      menu && "inline-flex items-center gap-0.5 xl:gap-1",
                      highlighted && "underline decoration-1",
                      item.id === "sale" && "text-sale",
                    )}
                  >
                    {item.badge && <NavBadge label={item.badge} />}
                    {item.label}
                    {menu && (
                      <ChevronDown
                        aria-hidden
                        strokeWidth={2}
                        className={cn(
                          "size-3 transition-transform duration-300 motion-reduce:transition-none xl:size-3.5",
                          expanded && "rotate-180",
                        )}
                      />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Centre — logo */}
          <div onMouseEnter={closeMega} className="justify-self-center">
            <Logo />
          </div>

          {/* Right — search (desktop), account, wishlist, cart */}
          <div onMouseEnter={closeMega} className="-me-2 justify-self-end">
            <HeaderActions
              className="gap-0.5 lg:gap-3"
              onSearchClick={openSearch}
              searchOpen={searchOpen}
            />
          </div>
        </Container>

        {/* Desktop only — its fixed column layout would overflow narrow viewports. */}
        <div className="hidden lg:block">
          <MegaPanel open={megaOpen} idFor={megaId} onNavigate={closeMega} />
        </div>
      </header>

      <MobileDrawer open={drawerOpen} onClose={closeDrawer} activeId={activeId} />
    </>
  );
}

/** Floating promo tag above a nav link; absolutely positioned so the row stays aligned. */
export function NavBadge({ label, className }: { label: string; className?: string }) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute bottom-full left-1/2 mb-0.5 inline-flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-sale px-1.5 py-[3px] text-[9px] leading-none font-semibold tracking-wide whitespace-nowrap text-white no-underline shadow-[0_4px_10px_-4px_rgb(229_72_77/0.7)] xl:text-[10px]",
        className,
      )}
    >
      {label}
      <Flame className="size-2.5 fill-current" strokeWidth={1.5} aria-hidden />
    </span>
  );
}
