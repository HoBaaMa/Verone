import { useState } from "react";
import { Copy, Pencil, Plus, Shuffle, Trash2 } from "lucide-react";
import { CouponError, type Coupon, type CouponType, type CurrencyCode, type UpsertCouponRequest } from "@/types";
import { adminCouponService } from "@/services";
import { cn } from "@/lib/cn";
import { useCouponStore } from "@/store/couponStore";
import { Card, Money, Segmented } from "../components/ui";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { SlideOver } from "../components/SlideOver";
import { Field, inputClass, SelectInput, Switch } from "../components/form";
import { FormActions, IconButton, MiniSwitch } from "../components/fields";
import { useAdminT } from "../i18n";
import { DAY_MS, formatAmount, formatShortDate } from "../lib";
import { toast } from "../toast";

const CODE = /^[A-Z0-9]{3,20}$/;

function useExpiry(coupon: Coupon) {
  const { t, lang, fmt } = useAdminT();
  const c = t.coupons;
  if (coupon.usageLimit !== undefined && coupon.usageCount >= coupon.usageLimit)
    return { label: c.usedUp, tone: "bg-cream-100 text-taupe-600 ring-cream-200" };
  if (!coupon.expiresAt) return { label: c.noExpiry, tone: "bg-cream-50 text-taupe-600 ring-cream-200" };
  const days = Math.ceil((new Date(coupon.expiresAt).getTime() - Date.now()) / DAY_MS);
  if (days < 0) return { label: c.expired, tone: "bg-sale/10 text-[#b8343a] ring-sale/25" };
  if (days === 0) return { label: c.expiresToday, tone: "bg-honey/12 text-[#9a6614] ring-honey/25" };
  if (days <= 14) return { label: fmt(c.expiresIn, { n: days }), tone: "bg-honey/12 text-[#9a6614] ring-honey/25" };
  return { label: fmt(c.expiresOn, { date: formatShortDate(coupon.expiresAt, lang) }), tone: "bg-sage/12 text-[#3f6b3e] ring-sage/25" };
}

function DiscountSummary({ coupon }: { coupon: Coupon }) {
  const { t, lang, fmt } = useAdminT();
  const c = t.coupons;
  const mins = Object.entries(coupon.minOrderAmount ?? {}).filter(([, v]) => v !== undefined) as [CurrencyCode, number][];
  return (
    <div>
      <p className="font-medium text-cocoa-900">
        {coupon.type === "percent" ? (
          <bdi dir="ltr" className="tabular-nums">{fmt(c.percent, { n: coupon.value })}</bdi>
        ) : coupon.type === "fixed" ? (
          <>
            {c.fixed.split("{amount}")[0]}
            <Money amount={coupon.value} currency={coupon.currency ?? "USD"} />
            {c.fixed.split("{amount}")[1]}
          </>
        ) : (
          c.freeShipping
        )}
      </p>
      {mins.length > 0 && (
        <p className="mt-0.5 text-[12px] text-taupe-500">
          {fmt(c.minOrder, { amounts: mins.map(([cur, v]) => formatAmount(v, cur, lang)).join(" · ") })}
        </p>
      )}
    </div>
  );
}

function ExpiryPill({ coupon }: { coupon: Coupon }) {
  const { label, tone } = useExpiry(coupon);
  return (
    <span className={cn("inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium tabular-nums ring-1 ring-inset", tone)}>
      {label}
    </span>
  );
}

function Usage({ coupon }: { coupon: Coupon }) {
  const pct = coupon.usageLimit ? Math.min(100, (coupon.usageCount / coupon.usageLimit) * 100) : 0;
  return (
    <div className="min-w-[96px]">
      <p dir="ltr" className="text-[13px] font-medium tabular-nums text-cocoa-900 rtl:text-end">
        {coupon.usageCount.toLocaleString("en-US")} / {coupon.usageLimit?.toLocaleString("en-US") ?? "∞"}
      </p>
      {coupon.usageLimit !== undefined && (
        <div className="mt-1 h-1 overflow-hidden rounded-full bg-cream-200">
          <div className="h-full rounded-full bg-cocoa-900" style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}

function CodeChip({ code }: { code: string }) {
  const { t, fmt } = useAdminT();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast(fmt(t.coupons.copied, { code }));
    } catch {
      toast(t.toast.error, "error");
    }
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={fmt(t.coupons.copy, { code })}
      title={fmt(t.coupons.copy, { code })}
      className="group inline-flex items-center gap-2 rounded-lg border border-dashed border-sand-300 bg-cream-50 px-2.5 py-1 font-mono text-[13px] font-semibold tracking-wider text-cocoa-900 transition-colors hover:border-cocoa-900"
      dir="ltr"
    >
      {code}
      <Copy className="size-3.5 text-taupe-500 group-hover:text-cocoa-900" strokeWidth={1.75} />
    </button>
  );
}

export default function AdminCouponsPage() {
  const { t, fmt } = useAdminT();
  const c = t.coupons;
  const coupons = useCouponStore((s) => s.coupons);
  const [editing, setEditing] = useState<Coupon | "new" | null>(null);
  const [deleting, setDeleting] = useState<Coupon | null>(null);

  const actions = (coupon: Coupon) => (
    <span className="flex items-center justify-end">
      <IconButton label={c.edit} onClick={() => setEditing(coupon)}>
        <Pencil className="size-3.5" strokeWidth={1.75} />
      </IconButton>
      <IconButton label={c.delete} danger onClick={() => setDeleting(coupon)}>
        <Trash2 className="size-3.5" strokeWidth={1.75} />
      </IconButton>
    </span>
  );
  const toggle = (coupon: Coupon) => (
    <MiniSwitch
      checked={coupon.active}
      label={fmt(c.toggleActive, { code: coupon.code })}
      onChange={(active) =>
        void adminCouponService.setCouponActive(coupon.id, active).then(() => toast(t.toast.saved))
      }
    />
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-medium leading-tight tracking-[-0.04em] text-cocoa-900">{c.title}</h1>
          <p className="mt-1 text-[14px] text-taupe-600">
            {c.lead} <span className="tabular-nums">· {fmt(c.count, { n: coupons.length })}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="flex h-10 items-center gap-1.5 rounded-full bg-cocoa-900 ps-3.5 pe-4.5 text-[13.5px] font-medium text-white shadow-[0_8px_20px_-10px_rgb(44_26_25/0.6)] hover:bg-cocoa-700"
        >
          <Plus className="size-4" strokeWidth={2} />
          {c.add}
        </button>
      </div>

      <Card className="overflow-hidden">
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[820px] text-[13.5px]">
            <thead>
              <tr className="border-b border-cream-200 bg-cream-50/70 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-taupe-500">
                {[c.colCode, c.colDiscount, c.colUsage, c.colExpiry, c.colActive].map((h) => (
                  <th key={h} className="px-4 py-3 text-start font-semibold first:ps-5">
                    {h}
                  </th>
                ))}
                <th className="px-4 py-3 pe-5 text-end font-semibold">{c.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {coupons.map((coupon) => (
                <tr key={coupon.id} className={cn("transition-colors hover:bg-cream-50", !coupon.active && "text-taupe-500")}>
                  <td className="px-4 py-3.5 ps-5"><CodeChip code={coupon.code} /></td>
                  <td className="px-4 py-3.5"><DiscountSummary coupon={coupon} /></td>
                  <td className="px-4 py-3.5"><Usage coupon={coupon} /></td>
                  <td className="px-4 py-3.5"><ExpiryPill coupon={coupon} /></td>
                  <td className="px-4 py-3.5">{toggle(coupon)}</td>
                  <td className="px-4 py-3.5 pe-5">{actions(coupon)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="divide-y divide-cream-200 md:hidden">
          {coupons.map((coupon) => (
            <li key={coupon.id} className="grid gap-3 px-4 py-4">
              <div className="flex items-center justify-between gap-3">
                <CodeChip code={coupon.code} />
                {toggle(coupon)}
              </div>
              <div className="flex items-start justify-between gap-3 text-[13px]">
                <DiscountSummary coupon={coupon} />
                <Usage coupon={coupon} />
              </div>
              <div className="flex items-center justify-between">
                <ExpiryPill coupon={coupon} />
                {actions(coupon)}
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <SlideOver
        open={editing !== null}
        onClose={() => setEditing(null)}
        closeLabel={t.drawer.close}
        title={editing === "new" ? c.newTitle : editing ? fmt(c.editTitle, { code: editing.code }) : ""}
      >
        <CouponForm key={editing === "new" ? "new" : editing?.id} coupon={editing === "new" ? null : editing} onDone={() => setEditing(null)} />
      </SlideOver>
      <ConfirmDialog
        open={!!deleting}
        title={deleting ? fmt(c.deleteTitle, { code: deleting.code }) : ""}
        body={c.deleteBody}
        confirmLabel={c.delete}
        onConfirm={() => {
          if (!deleting) return;
          const code = deleting.code;
          void adminCouponService.deleteCoupon(deleting.id).then(() => toast(fmt(t.toast.deleted, { name: code })));
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

interface FormState {
  code: string;
  type: CouponType;
  value: string;
  currency: CurrencyCode;
  minUSD: string;
  minEGP: string;
  expiresAt: string;
  usageLimit: string;
  active: boolean;
}

const toForm = (c: Coupon | null): FormState => ({
  code: c?.code ?? "",
  type: c?.type ?? "percent",
  value: c && c.type !== "free-shipping" ? String(c.value) : "",
  currency: c?.currency ?? "EGP",
  minUSD: c?.minOrderAmount?.USD?.toString() ?? "",
  minEGP: c?.minOrderAmount?.EGP?.toString() ?? "",
  expiresAt: c?.expiresAt?.slice(0, 10) ?? "",
  usageLimit: c?.usageLimit?.toString() ?? "",
  active: c?.active ?? true,
});

const randomCode = () =>
  `VERONE${Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("")}`;

function CouponForm({ coupon, onDone }: { coupon: Coupon | null; onDone: () => void }) {
  const { t, lang, fmt } = useAdminT();
  const c = t.coupons;
  const [f, setF] = useState<FormState>(() => toForm(coupon));
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<FormState>) => setF((x) => ({ ...x, ...patch }));
  const num = (s: string) => (s.trim() === "" ? undefined : Number(s));

  const submit = async () => {
    const e: typeof errors = {};
    const code = f.code.trim().toUpperCase();
    if (!CODE.test(code)) e.code = c.errCode;
    const value = Number(f.value);
    if (f.type === "percent" && !(value >= 1 && value <= 100)) e.value = c.errPercent;
    if (f.type === "fixed" && !(value > 0)) e.value = c.errAmount;
    for (const k of ["minUSD", "minEGP"] as const) {
      const v = num(f[k]);
      if (v !== undefined && !(v > 0)) e[k] = c.errAmount;
    }
    const limit = num(f.usageLimit);
    if (limit !== undefined && !(Number.isInteger(limit) && limit >= 1)) e.usageLimit = c.errLimit;
    setErrors(e);
    if (Object.keys(e).length) return;

    const minUSD = num(f.minUSD);
    const minEGP = num(f.minEGP);
    const input: UpsertCouponRequest = {
      code,
      type: f.type,
      value: f.type === "free-shipping" ? 0 : value,
      currency: f.type === "fixed" ? f.currency : undefined,
      minOrderAmount:
        minUSD !== undefined || minEGP !== undefined
          ? { ...(minUSD !== undefined ? { USD: minUSD } : {}), ...(minEGP !== undefined ? { EGP: minEGP } : {}) }
          : undefined,
      // End of the chosen day, local time.
      expiresAt: f.expiresAt ? new Date(`${f.expiresAt}T23:59:59`).toISOString() : undefined,
      usageLimit: limit,
      active: f.active,
    };
    setSaving(true);
    try {
      if (coupon) await adminCouponService.updateCoupon(coupon.id, input);
      else await adminCouponService.createCoupon(input);
      toast(fmt(coupon ? t.toast.updated : t.toast.created, { name: code }));
      onDone();
    } catch (err) {
      if (err instanceof CouponError && err.code === "code_taken") setErrors({ code: c.errCodeTaken });
      else toast(t.toast.error, "error");
    } finally {
      setSaving(false);
    }
  };

  const numberInput = (key: keyof FormState, prefix?: string) => (
    <div dir="ltr" className="relative">
      {prefix && <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-[13px] text-taupe-500">{prefix}</span>}
      <input
        id={`coupon-${key}`}
        type="number"
        inputMode="decimal"
        min={0}
        value={f[key] as string}
        onChange={(ev) => set({ [key]: ev.target.value })}
        aria-invalid={!!errors[key]}
        className={cn(inputClass(errors[key]), "tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none", prefix && (prefix.length > 1 ? "ps-9" : "ps-7"))}
      />
    </div>
  );

  return (
    <form
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        void submit();
      }}
      className="grid gap-5"
    >
      <Field id="coupon-code" label={c.code} hint={c.codeHint} error={errors.code}>
        <div className="flex gap-2">
          <input
            id="coupon-code"
            dir="ltr"
            value={f.code}
            onChange={(ev) => set({ code: ev.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })}
            aria-invalid={!!errors.code}
            className={cn(inputClass(errors.code), "font-mono font-semibold tracking-wider")}
          />
          <button
            type="button"
            onClick={() => set({ code: randomCode() })}
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-cream-200 px-4 text-[13px] font-medium text-cocoa-900 hover:bg-cream-100"
          >
            <Shuffle className="size-3.5" strokeWidth={1.75} />
            {c.generate}
          </button>
        </div>
      </Field>
      <Field label={c.type}>
        <div>
          <Segmented<CouponType>
            label={c.type}
            value={f.type}
            onChange={(type) => set({ type })}
            options={[
              { value: "percent", label: c.typePercent },
              { value: "fixed", label: c.typeFixed },
              { value: "free-shipping", label: c.typeShipping },
            ]}
          />
        </div>
      </Field>
      {f.type !== "free-shipping" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="coupon-value" label={c.value} error={errors.value}>
            {numberInput("value", f.type === "percent" ? "%" : f.currency === "EGP" ? "E£" : "$")}
          </Field>
          {f.type === "fixed" && (
            <Field id="coupon-currency" label={c.currency} hint={c.currencyHint}>
              <SelectInput id="coupon-currency" value={f.currency} onChange={(v) => set({ currency: v as CurrencyCode })}>
                <option value="EGP">EGP</option>
                <option value="USD">USD</option>
              </SelectInput>
            </Field>
          )}
        </div>
      )}
      <fieldset className="grid gap-2">
        <legend className="mb-1 flex w-full justify-between text-[13px] font-medium text-cocoa-900">
          {c.minimums}
          <span className="text-[11.5px] font-normal text-taupe-500">{c.minimumsHint}</span>
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <Field id="coupon-minUSD" label="USD" error={errors.minUSD}>{numberInput("minUSD", "$")}</Field>
          <Field id="coupon-minEGP" label="EGP" error={errors.minEGP}>{numberInput("minEGP", "E£")}</Field>
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="coupon-expires" label={c.expiresAt} aside={c.optional}>
          <input id="coupon-expires" type="date" dir="ltr" value={f.expiresAt} onChange={(ev) => set({ expiresAt: ev.target.value })} className={cn(inputClass(), "tabular-nums")} />
        </Field>
        <Field id="coupon-usageLimit" label={c.usageLimit} hint={c.usageLimitHint} error={errors.usageLimit}>
          {numberInput("usageLimit")}
        </Field>
      </div>
      {coupon && (
        <p className="text-[12.5px] text-taupe-500">
          {c.colUsage}: <bdi dir="ltr" className="tabular-nums">{coupon.usageCount}</bdi>
          {coupon.expiresAt && <> · {formatShortDate(coupon.expiresAt, lang)}</>}
        </p>
      )}
      <div className="rounded-2xl bg-cream-50 p-4">
        <Switch checked={f.active} onChange={(active) => set({ active })} label={c.activeLabel} description={c.activeHint} />
      </div>
      <FormActions saving={saving} saveLabel={coupon ? c.save : c.create} onCancel={onDone} />
    </form>
  );
}
