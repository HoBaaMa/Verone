import { useState, type FormEvent } from "react";
import { Navigate, Link as RouterLink, useLocation } from "react-router";
import { ArrowRight, Eye, EyeOff, Languages, Sparkles } from "lucide-react";
import { localizePath } from "@/i18n/config";
import { useNavigate } from "@/i18n/navigation";
import logoSrc from "@/imports/Veron_-Logo.png";
import { cn } from "@/lib/cn";
import { useAdminDocument } from "../components/AdminLayout";
import { useAdminT } from "../i18n";
import { DEMO_ADMIN, useAdminSession } from "../store";

const fieldClass =
  "h-12 w-full rounded-2xl border border-cream-200 bg-white px-4 text-[14px] text-cocoa-900 outline-none transition-[border-color,box-shadow] placeholder:text-taupe-500 focus:border-sand-400 focus:shadow-[0_0_0_4px_rgb(243_233_223/0.7)]";

export default function AdminLoginPage() {
  const lang = useAdminDocument();
  const { t } = useAdminT();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { admin, signIn } = useAdminSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [reveal, setReveal] = useState(false);
  const [error, setError] = useState(false);

  if (admin) return <Navigate to={localizePath("/admin", lang)} replace />;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (signIn(email, password)) navigate("/admin", { replace: true });
    else setError(true);
  };
  const target = lang === "ar" ? "en" : "ar";

  return (
    <div className="grid min-h-screen bg-cream-50 lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-cocoa-900 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_20%_10%,rgb(201_184_168/0.28),transparent_60%),radial-gradient(90%_70%_at_90%_100%,rgb(74_50_46/0.9),transparent_70%)]" />
        <div className="relative flex h-full flex-col justify-between p-12 text-cream-50">
          <img src={logoSrc} alt="Veroné" className="h-7 w-auto self-start brightness-0 invert" />
          <div className="max-w-md">
            <p className="text-[44px] font-medium leading-[1.05] tracking-[-0.04em]">
              {t.login.aside}
            </p>
            <div className="mt-10 grid grid-cols-3 gap-px overflow-hidden rounded-2xl bg-white/10">
              {[
                ["EG · US", lang === "ar" ? "منطقتان" : "Two regions"],
                ["EGP · USD", lang === "ar" ? "عملتان" : "Dual pricing"],
                ["EN · ع", lang === "ar" ? "لغتان" : "Bilingual"],
              ].map(([a, b]) => (
                <div key={a} className="bg-cocoa-900/60 p-4">
                  <p className="text-[15px] font-semibold" dir="ltr">
                    {a}
                  </p>
                  <p className="mt-1 text-[12px] text-cream-200/70">{b}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="text-[12px] text-cream-200/60">© Veroné {new Date().getFullYear()}</p>
        </div>
      </aside>

      <main className="flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between">
          <img src={logoSrc} alt="Veroné" className="h-6 w-auto lg:invisible" />
          <RouterLink
            to={localizePath(pathname, target)}
            lang={target}
            className="flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-cocoa-900 hover:bg-cream-100"
          >
            <Languages className="size-4" strokeWidth={1.75} />
            {lang === "ar" ? "EN" : "العربية"}
          </RouterLink>
        </div>

        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-taupe-500">
            {t.login.eyebrow}
          </p>
          <h1 className="mt-3 text-[38px] font-medium leading-tight tracking-[-0.04em] text-cocoa-900">
            {t.login.title}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-taupe-600">{t.login.lead}</p>

          <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-cocoa-900">
                {t.login.email}
              </span>
              <input
                type="email"
                autoComplete="username"
                dir="ltr"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(false);
                }}
                className={cn(fieldClass, "text-start rtl:text-right", error && "border-sale/50")}
                placeholder="name@verone.store"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-cocoa-900">
                {t.login.password}
              </span>
              <span className="relative block">
                <input
                  type={reveal ? "text" : "password"}
                  autoComplete="current-password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(false);
                  }}
                  className={cn(fieldClass, "pe-12 rtl:text-right", error && "border-sale/50")}
                />
                <button
                  type="button"
                  onClick={() => setReveal(!reveal)}
                  aria-label={
                    lang === "ar"
                      ? reveal
                        ? "إخفاء كلمة المرور"
                        : "إظهار كلمة المرور"
                      : reveal
                        ? "Hide password"
                        : "Show password"
                  }
                  className="absolute end-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-taupe-500 hover:bg-cream-100 hover:text-cocoa-900"
                >
                  {reveal ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </span>
            </label>
            {error && (
              <p role="alert" className="text-[13px] text-[#b8343a]">
                {t.login.error}
              </p>
            )}
            <button
              type="submit"
              className="group flex h-12 w-full items-center justify-center gap-2 rounded-full bg-cocoa-900 text-[14.5px] font-medium text-white transition-[background-color,scale] hover:bg-cocoa-700 active:scale-[0.98]"
            >
              {t.login.submit}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
            </button>
          </form>

          <div className="mt-8 rounded-2xl border border-dashed border-sand-300 bg-cream-100/60 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-[13px] font-medium text-cocoa-900">
                <Sparkles className="size-4 text-honey" strokeWidth={1.75} />
                {t.login.demo}
              </p>
              <button
                type="button"
                onClick={() => {
                  setEmail(DEMO_ADMIN.email);
                  setPassword(DEMO_ADMIN.password);
                  setError(false);
                }}
                className="rounded-full bg-white px-3 py-1.5 text-[12px] font-medium text-cocoa-900 shadow-sm ring-1 ring-cream-200 hover:bg-cream-50"
              >
                {t.login.useDemo}
              </button>
            </div>
            <p className="mt-2 text-[12.5px] tabular-nums text-taupe-600" dir="ltr">
              {DEMO_ADMIN.email} · {DEMO_ADMIN.password}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
