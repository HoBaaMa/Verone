import type { ComponentType } from "react";
import {
  BadgePercent,
  Boxes,
  ExternalLink,
  LayoutDashboard,
  LayoutTemplate,
  Layers,
  MessageSquareQuote,
  PanelLeftClose,
  PanelLeftOpen,
  ShoppingBag,
  Tag,
  Users,
  X,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useBarePathname } from "@/i18n/useLang";
import logoSrc from "@/imports/Veron_-Logo.png";
import { cn } from "@/lib/cn";
import { useAdminT, type AdminMessages } from "../i18n";
import { useAdminOrders, useAdminUi } from "../store";

type NavKey = keyof AdminMessages["nav"];

interface NavItem {
  key: NavKey;
  to: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
}

export const NAV_GROUPS: Array<{ label: NavKey; items: NavItem[] }> = [
  {
    label: "operations",
    items: [
      { key: "overview", to: "/admin", icon: LayoutDashboard },
      { key: "orders", to: "/admin/orders", icon: ShoppingBag },
      { key: "customers", to: "/admin/customers", icon: Users },
    ],
  },
  {
    label: "catalog",
    items: [
      { key: "products", to: "/admin/products", icon: Boxes },
      { key: "brands", to: "/admin/brands", icon: Tag },
      { key: "collections", to: "/admin/collections", icon: Layers },
    ],
  },
  {
    label: "storefront",
    items: [
      { key: "merchandising", to: "/admin/content", icon: LayoutTemplate },
      { key: "coupons", to: "/admin/coupons", icon: BadgePercent },
      { key: "reviews", to: "/admin/reviews", icon: MessageSquareQuote },
    ],
  },
];

function SidebarBody({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { t } = useAdminT();
  const path = useBarePathname();
  const pending = useAdminOrders().filter((o) => o.status === "pending").length;
  const toggle = useAdminUi((s) => s.toggleCollapsed);

  return (
    <div className="flex h-full flex-col">
      <div
        className={cn("flex h-16 items-center gap-2.5", collapsed ? "justify-center px-3" : "px-5")}
      >
        <Link
          to="/admin"
          onClick={onNavigate}
          className="flex min-w-0 items-center gap-2.5"
          aria-label="Veroné Admin"
        >
          {collapsed ? (
            <span className="flex size-9 items-center justify-center rounded-xl bg-cocoa-900 text-[15px] font-semibold text-white">
              V
            </span>
          ) : (
            <>
              <img src={logoSrc} alt="Veroné" width={2172} height={724} className="h-6 w-auto" />
              <span className="rounded-full bg-cocoa-900 px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white">
                {t.adminPill}
              </span>
            </>
          )}
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-2" aria-label="Admin">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mt-4 first:mt-1">
            {collapsed ? (
              <div className="mx-auto mb-2 h-px w-6 bg-cream-200" aria-hidden />
            ) : (
              <p className="mb-1.5 px-3 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-taupe-500">
                {t.nav[group.label]}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map(({ key, to, icon: Icon }) => {
                const active = to === "/admin" ? path === "/admin" : path.startsWith(to);
                const badge = key === "orders" && pending > 0 ? pending : null;
                return (
                  <li key={key}>
                    <Link
                      to={to}
                      onClick={onNavigate}
                      title={collapsed ? t.nav[key] : undefined}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex h-10 items-center gap-3 rounded-xl text-[13.5px] font-medium transition-colors",
                        collapsed ? "justify-center" : "px-3",
                        active
                          ? "bg-cream-100 text-cocoa-900"
                          : "text-taupe-600 hover:bg-cream-50 hover:text-cocoa-900",
                      )}
                    >
                      {active && (
                        <span
                          className="absolute inset-y-2.5 start-0 w-[3px] rounded-full bg-cocoa-900"
                          aria-hidden
                        />
                      )}
                      <Icon className="size-[18px] shrink-0" strokeWidth={1.75} />
                      {!collapsed && <span className="flex-1 truncate">{t.nav[key]}</span>}
                      {badge !== null &&
                        (collapsed ? (
                          <span className="absolute end-2 top-2 size-2 rounded-full bg-honey ring-2 ring-white" />
                        ) : (
                          <span className="relative flex items-center gap-1.5 rounded-full bg-honey/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#9a6614]">
                            <span className="relative flex size-1.5">
                              <span className="absolute inline-flex size-full animate-ping rounded-full bg-honey opacity-60 motion-reduce:hidden" />
                              <span className="relative inline-flex size-1.5 rounded-full bg-honey" />
                            </span>
                            {badge}
                          </span>
                        ))}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div
        className={cn(
          "space-y-1 border-t border-cream-200 p-3",
          collapsed && "flex flex-col items-center",
        )}
      >
        <a
          href={import.meta.env.BASE_URL}
          target="_blank"
          rel="noreferrer"
          title={collapsed ? t.nav.viewStore : undefined}
          className={cn(
            "flex h-10 items-center gap-3 rounded-xl text-[13px] font-medium text-taupe-600 transition-colors hover:bg-cream-50 hover:text-cocoa-900",
            collapsed ? "w-10 justify-center" : "px-3",
          )}
        >
          <ExternalLink className="size-[17px] shrink-0" strokeWidth={1.75} />
          {!collapsed && t.nav.viewStore}
        </a>
        {!onNavigate && (
          <button
            type="button"
            onClick={toggle}
            aria-label={collapsed ? t.nav.expand : t.nav.collapse}
            title={collapsed ? t.nav.expand : undefined}
            className={cn(
              "flex h-10 items-center gap-3 rounded-xl text-[13px] font-medium text-taupe-600 transition-colors hover:bg-cream-50 hover:text-cocoa-900",
              collapsed ? "w-10 justify-center" : "w-full px-3",
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-[17px] rtl:-scale-x-100" strokeWidth={1.75} />
            ) : (
              <PanelLeftClose className="size-[17px] rtl:-scale-x-100" strokeWidth={1.75} />
            )}
            {!collapsed && t.nav.collapse}
          </button>
        )}
      </div>
    </div>
  );
}

export function AdminSidebar() {
  const { t } = useAdminT();
  const { collapsed, mobileNavOpen, setMobileNav } = useAdminUi();
  const close = () => setMobileNav(false);

  return (
    <>
      <aside
        className={cn(
          "fixed inset-y-0 start-0 z-40 hidden border-e border-cream-200 bg-white transition-[width] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] lg:block",
          collapsed ? "w-[76px]" : "w-60",
        )}
      >
        <SidebarBody collapsed={collapsed} />
      </aside>

      {/* Mobile drawer */}
      <div
        className={cn("fixed inset-0 z-[80] lg:hidden", !mobileNavOpen && "pointer-events-none")}
      >
        <div
          onClick={close}
          className={cn(
            "absolute inset-0 bg-cocoa-900/30 backdrop-blur-[2px] transition-opacity duration-300",
            mobileNavOpen ? "opacity-100" : "opacity-0",
          )}
          aria-hidden
        />
        <aside
          aria-hidden={!mobileNavOpen}
          inert={!mobileNavOpen}
          className={cn(
            "absolute inset-y-0 start-0 w-[280px] max-w-[86vw] rounded-e-3xl bg-white shadow-xl transition-[translate] duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)]",
            mobileNavOpen ? "translate-x-0" : "-translate-x-full rtl:translate-x-full",
          )}
        >
          <button
            type="button"
            onClick={close}
            aria-label={t.nav.closeMenu}
            className="absolute end-3 top-3.5 flex size-9 items-center justify-center rounded-full text-taupe-600 hover:bg-cream-100"
          >
            <X className="size-4" />
          </button>
          <SidebarBody collapsed={false} onNavigate={close} />
        </aside>
      </div>
    </>
  );
}
