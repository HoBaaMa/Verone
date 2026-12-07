import { ArrowRight, LayoutDashboard } from "lucide-react";
import { DEMO_ADMIN } from "@/config/demo";
import { Link } from "@/i18n/navigation";
import { useT } from "@/i18n/useT";
import { useUiStore } from "@/store/uiStore";

/** Portfolio entry point to the admin dashboard, with the demo credentials on show. */
export function DashboardDemoCard() {
  const { m } = useT();
  const close = useUiStore((s) => s.closeAccountDrawer);
  return (
    <section
      aria-labelledby="dashboard-demo-title"
      className="mt-8 mb-8 rounded-[var(--radius-card)] bg-cocoa-900 p-5 text-cream-50"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10">
          <LayoutDashboard className="size-[18px]" strokeWidth={1.75} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[10.5px] font-semibold tracking-[0.16em] text-sand-400 uppercase">
            {m.account.dashboardBadge}
          </p>
          <h3 id="dashboard-demo-title" className="mt-0.5 text-[17px] font-semibold tracking-tight">
            {m.account.dashboardTitle}
          </h3>
          <p className="mt-1 text-[13px] leading-relaxed text-cream-50/70">{m.account.dashboardLead}</p>
        </div>
      </div>

      <dl className="mt-4 rounded-xl bg-white/[0.06] px-3.5 py-3 text-[12.5px] ring-1 ring-white/10">
        <dt className="text-cream-50/55">{m.account.dashboardCredentials}</dt>
        <dd dir="ltr" className="mt-1 font-mono text-[12.5px] text-cream-50 rtl:text-end">
          {DEMO_ADMIN.email} · {DEMO_ADMIN.password}
        </dd>
      </dl>

      <Link
        to="/admin/login"
        onClick={close}
        className="group mt-4 flex h-11 items-center justify-center gap-2 rounded-full bg-white text-[14px] font-medium text-cocoa-900 transition-colors hover:bg-cream-100"
      >
        {m.account.dashboardCta}
        <ArrowRight
          className="size-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
          strokeWidth={1.75}
          aria-hidden
        />
      </Link>
    </section>
  );
}
