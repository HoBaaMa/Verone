import { useId } from "react";
import { Star } from "lucide-react";
import type { AdminProduct, CurrencyCode } from "@/types";
import { cn } from "@/lib/cn";
import { pricePoint } from "@/lib/pricing";
import { EGP_PER_USD } from "../../lib";
import { isCriticalStock, LOW_STOCK_THRESHOLD } from "../../config";
import { useAdminT } from "../../i18n";
import { discountFrom } from "../../productForm";
import { Field, inputClass, SectionCard, Switch } from "../form";
import { Money } from "../ui";
import type { SectionProps } from "./types";

const SYMBOL: Record<CurrencyCode, string> = { USD: "$", EGP: "E£" };

function MoneyInput({
  id,
  currency,
  value,
  onChange,
  error,
}: {
  id: string;
  currency: CurrencyCode;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <div dir="ltr" className="relative">
      <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-[13.5px] text-taupe-500">
        {SYMBOL[currency]}
      </span>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        step={currency === "USD" ? 0.01 : 1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        className={cn(
          inputClass(error),
          "tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none",
          currency === "USD" ? "ps-7" : "ps-9",
        )}
      />
    </div>
  );
}

function PriceBlock({
  currency,
  required,
  form,
  update,
  errors,
}: SectionProps & { currency: CurrencyCode; required: boolean }) {
  const { t, fmt } = useAdminT();
  const e = t.editor;
  const uid = useId();
  const priceKey = currency === "USD" ? "usdPrice" : "egpPrice";
  const compareKey = currency === "USD" ? "usdCompare" : "egpCompare";
  const off = discountFrom(form[priceKey], form[compareKey]);
  return (
    <div className="rounded-2xl border border-cream-200 bg-cream-50/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="flex items-center gap-2 text-[13px] font-semibold text-cocoa-900">
          <span dir="ltr">{currency}</span>
          <span
            className={cn(
              "rounded-full px-1.5 py-px text-[10.5px] font-medium",
              required ? "bg-cocoa-900 text-white" : "bg-cream-200 text-taupe-600",
            )}
          >
            {required ? e.required : e.optional}
          </span>
        </span>
        {off > 0 && (
          <span
            dir="ltr"
            className="rounded-full bg-sale/10 px-2 py-0.5 text-[11.5px] font-semibold tabular-nums text-[#b8343a]"
          >
            {fmt(e.discount, { p: off })}
          </span>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field id={`${uid}-p`} label={e.price} error={errors[priceKey]}>
          <MoneyInput
            id={`${uid}-p`}
            currency={currency}
            value={form[priceKey]}
            onChange={(v) => update({ [priceKey]: v })}
            error={errors[priceKey]}
          />
        </Field>
        <Field id={`${uid}-c`} label={e.compareAt} error={errors[compareKey]}>
          <MoneyInput
            id={`${uid}-c`}
            currency={currency}
            value={form[compareKey]}
            onChange={(v) => update({ [compareKey]: v })}
            error={errors[compareKey]}
          />
        </Field>
      </div>
      {currency === "EGP" && <EgpFallbackHint form={form} />}
    </div>
  );
}

/** When EGP is left empty, shows the converted price shoppers will actually see. */
function EgpFallbackHint({ form }: { form: SectionProps["form"] }) {
  const { t, fmt } = useAdminT();
  const usd = Number(form.usdPrice);
  if (form.egpPrice.trim() !== "" || !(usd > 0)) return null;
  const compare = Number(form.usdCompare);
  const auto = pricePoint(
    { USD: { price: usd, compareAtPrice: compare > usd ? compare : undefined } },
    "EGP",
  );
  const [before, after] = t.editor.egpAuto.split("{price}");
  return (
    <p className="mt-3 rounded-xl bg-white px-3 py-2 text-[12px] leading-snug text-taupe-600 ring-1 ring-inset ring-cream-200">
      {before}
      <Money amount={auto.price} currency="EGP" className="font-semibold text-cocoa-900" />
      {fmt(after, { rate: EGP_PER_USD })}
      {auto.compareAtPrice !== undefined && (
        <>
          {" "}
          {t.editor.egpAutoCompare.split("{price}")[0]}
          <Money amount={auto.compareAtPrice} currency="EGP" className="font-medium" />
          {t.editor.egpAutoCompare.split("{price}")[1]}
        </>
      )}
    </p>
  );
}

export function PricingCard(props: SectionProps) {
  const { t } = useAdminT();
  return (
    <SectionCard title={t.editor.pricing} lead={t.editor.pricingLead}>
      <div className="grid gap-3">
        <PriceBlock {...props} currency="USD" required />
        <PriceBlock {...props} currency="EGP" required={false} />
      </div>
    </SectionCard>
  );
}

export function InventoryCard({ form, update, errors }: SectionProps) {
  const { t, fmt } = useAdminT();
  const e = t.editor;
  const uid = useId();
  const units = Number(form.stock);
  const valid = Number.isInteger(units) && units >= 0;
  const live = form.inStock && valid && units > 0;
  const add = (n: number) => update((f) => ({ stock: String(Math.max(0, (Number(f.stock) || 0) + n)) }));
  return (
    <SectionCard title={e.inventory}>
      <Field id={`${uid}-stock`} label={e.stock} error={errors.stock}>
        <div className="flex gap-2">
          <input
            id={`${uid}-stock`}
            dir="ltr"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={form.stock}
            onChange={(ev) => update({ stock: ev.target.value })}
            aria-invalid={!!errors.stock}
            className={cn(
              inputClass(errors.stock),
              "min-w-0 flex-1 tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none",
            )}
          />
          {[10, 25].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => add(n)}
              className="h-11 shrink-0 rounded-full border border-cream-200 px-3.5 text-[13px] font-medium tabular-nums text-cocoa-900 transition-colors hover:border-cocoa-900"
            >
              <span dir="ltr">+{n}</span>
            </button>
          ))}
        </div>
      </Field>
      {valid && units > 0 && units <= LOW_STOCK_THRESHOLD && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream-200">
          <div
            className={cn("h-full rounded-full", isCriticalStock(units) ? "bg-sale" : "bg-honey")}
            style={{ width: `${(units / LOW_STOCK_THRESHOLD) * 100}%` }}
          />
        </div>
      )}
      <div className="mt-5 border-t border-cream-200 pt-4">
        <Switch
          checked={form.inStock}
          onChange={(inStock) => update({ inStock })}
          label={e.available}
          description={e.availableHint}
        />
      </div>
      <p
        className={cn(
          "mt-4 flex items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] font-medium",
          live ? "bg-sage/10 text-[#3f6b3e]" : "bg-sale/[0.07] text-[#b8343a]",
        )}
      >
        <span className={cn("size-1.5 rounded-full", live ? "bg-sage" : "bg-sale")} />
        {live ? e.statusLive : e.statusOut}
        {valid && (
          <span className="ms-auto tabular-nums opacity-80">{fmt(t.products.units, { n: units })}</span>
        )}
      </p>
    </SectionCard>
  );
}

export function MerchCard({ form, update, product }: SectionProps & { product?: AdminProduct | null }) {
  const { t, fmt } = useAdminT();
  const e = t.editor;
  return (
    <SectionCard title={e.merch}>
      <div className="grid gap-4">
        <Switch checked={form.isBestSeller} onChange={(isBestSeller) => update({ isBestSeller })} label={e.bestSeller} />
        <Switch checked={form.isNew} onChange={(isNew) => update({ isNew })} label={e.newArrival} />
      </div>
      {product && (
        <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-cream-200 pt-4">
          <div className="rounded-xl bg-cream-50 p-3">
            <dt className="text-[11.5px] font-medium text-taupe-500">{e.popularity}</dt>
            <dd className="mt-1 text-[18px] font-semibold tabular-nums text-cocoa-900">{product.popularity}</dd>
          </div>
          <div className="rounded-xl bg-cream-50 p-3">
            <dt className="text-[11.5px] font-medium text-taupe-500">{e.rating}</dt>
            <dd className="mt-1 flex items-center gap-1 text-[18px] font-semibold tabular-nums text-cocoa-900">
              <Star className="size-3.5 fill-honey text-honey" aria-hidden />
              {product.rating.toFixed(1)}
            </dd>
            <dd className="text-[11.5px] tabular-nums text-taupe-500">
              {fmt(e.reviews, { n: product.reviewCount })}
            </dd>
          </div>
        </dl>
      )}
    </SectionCard>
  );
}
