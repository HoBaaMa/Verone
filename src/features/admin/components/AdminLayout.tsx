import { useLayoutEffect } from "react";
import { Navigate, Outlet, ScrollRestoration, useLocation } from "react-router";
import { dirOf, localizePath } from "@/i18n/config";
import { useLang } from "@/i18n/useLang";
import { cn } from "@/lib/cn";
import { useAdminSession, useAdminUi } from "../store";
import { AdminSidebar } from "./AdminSidebar";
import { AdminTopbar } from "./AdminTopbar";
import { OrderDrawer } from "./OrderDrawer";
import { Toaster } from "../toast";

/** Sets document language and direction for admin routes (`/ar/admin` → RTL). */
export function useAdminDocument() {
  const lang = useLang();
  useLayoutEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dirOf(lang);
    document.title = "Veroné Admin";
  }, [lang]);
  return lang;
}

export function AdminLayout() {
  const lang = useAdminDocument();
  const { pathname } = useLocation();
  const admin = useAdminSession((s) => s.admin);
  const collapsed = useAdminUi((s) => s.collapsed);

  if (!admin) return <Navigate to={localizePath("/admin/login", lang)} replace />;

  return (
    <div className="min-h-screen bg-cream-50 text-cocoa-900 [font-variant-numeric:tabular-nums_lining-nums]">
      <AdminSidebar />
      <div
        className={cn(
          "transition-[padding] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]",
          collapsed ? "lg:ps-[76px]" : "lg:ps-60",
        )}
      >
        <AdminTopbar />
        <main className="mx-auto max-w-[1440px] px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8">
          <div key={pathname} className="animate-page-in motion-reduce:animate-none">
            <Outlet />
          </div>
        </main>
      </div>
      <OrderDrawer />
      <Toaster />
      <ScrollRestoration />
    </div>
  );
}
