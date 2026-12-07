import { useEffect, useId, useMemo, useRef, useState } from "react";
import { BadgeCheck, Star, X } from "lucide-react";
import type { Product, ReviewRating, SkinType } from "@/types";
import { reviewService } from "@/services";
import { facetText } from "@/data/mock/taxonomy";
import { useAsync } from "@/lib/useAsync";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/useT";
import { Button } from "@/components/ui/Button";
import { useReviewRevision, useReviewSummary } from "@/store/reviewStore";

const PAGE = 5;
const SKIN_TYPES: SkinType[] = ["oily", "combination", "dry", "normal", "sensitive"];

export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span dir="ltr" className={cn("inline-flex items-center gap-0.5", className)} aria-hidden>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(
            "size-3.5",
            n <= Math.round(rating) ? "fill-cocoa-900 text-cocoa-900" : "fill-cream-200 text-cream-200",
          )}
          strokeWidth={1.5}
        />
      ))}
    </span>
  );
}

/** PDP reviews: rating histogram, skin-type filter, review list and a "Write a review" dialog. */
export function ProductReviews({ product }: { product: Product }) {
  const { m, fmt, lang } = useT();
  const t = m.reviews;
  const revision = useReviewRevision();
  const summary = useReviewSummary(product.id);
  const { data: reviews } = useAsync(() => reviewService.getReviews(product.id), [product.id, revision]);
  const [skin, setSkin] = useState<SkinType | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [writing, setWriting] = useState(false);
  const skinLabel = (s: SkinType) => facetText("skinTypes", lang).labels[s] ?? s;

  const skinOptions = useMemo(
    () => SKIN_TYPES.filter((s) => reviews?.some((r) => r.skinType === s)),
    [reviews],
  );
  const filtered = (reviews ?? []).filter((r) => !skin || r.skinType === skin);

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="scroll-mt-32 pt-24 sm:pt-28">
      <div className="mx-auto max-w-[1320px] px-4 lg:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-cream-200 pb-6">
          <h2
            id="reviews-heading"
            className="text-[clamp(2rem,4vw,3rem)] leading-[0.95] font-semibold tracking-[var(--tracking-display)]"
          >
            {t.title}
          </h2>
          <Button variant="outline" onClick={() => setWriting(true)}>
            {t.write}
          </Button>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-16">
          {/* Summary */}
          <div className="lg:sticky lg:top-36 lg:self-start">
            {summary.count > 0 ? (
              <>
                <div className="flex items-end gap-3">
                  <span className="text-[56px] leading-none font-semibold tracking-[-0.04em] tabular-nums" dir="ltr">
                    {summary.average.toFixed(1)}
                  </span>
                  <div className="pb-1.5">
                    <Stars rating={summary.average} />
                    <p className="mt-1 text-[13px] text-taupe-600">
                      <span className="sr-only">{fmt(t.outOf, { rating: summary.average.toFixed(1) })} · </span>
                      {fmt(t.basedOn, { count: summary.count })}
                    </p>
                  </div>
                </div>
                <ul className="mt-6 space-y-2">
                  {[5, 4, 3, 2, 1].map((n) => {
                    const count = summary.histogram[n - 1];
                    const pct = summary.count ? (count / summary.count) * 100 : 0;
                    return (
                      <li key={n} className="flex items-center gap-3 text-[13px]">
                        <span className="w-14 shrink-0 text-taupe-600">
                          {n === 1 ? t.starsOne : fmt(t.stars, { n })}
                        </span>
                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-cream-200">
                          <span className="block h-full rounded-full bg-cocoa-900" style={{ width: `${pct}%` }} />
                        </span>
                        <span className="w-6 shrink-0 text-end tabular-nums text-taupe-500">{count}</span>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <p className="text-[15px] leading-relaxed text-taupe-600">{t.none}</p>
            )}
          </div>

          {/* List */}
          <div className="min-w-0">
            {skinOptions.length > 0 && (
              <div role="group" aria-label={t.filterBySkin} className="mb-6 flex flex-wrap gap-2">
                {[null, ...skinOptions].map((s) => (
                  <button
                    key={s ?? "all"}
                    type="button"
                    aria-pressed={skin === s}
                    onClick={() => {
                      setSkin(s);
                      setShown(PAGE);
                    }}
                    className={cn(
                      "h-9 rounded-full px-4 text-[13px] font-medium transition-colors",
                      skin === s ? "bg-cocoa-900 text-white" : "bg-cream-100 text-cocoa-900 hover:bg-cream-200",
                    )}
                  >
                    {s ? fmt(t.skinPill, { type: skinLabel(s) }) : t.allSkin}
                  </button>
                ))}
              </div>
            )}

            {reviews && filtered.length === 0 && summary.count > 0 && (
              <p className="py-8 text-[14px] text-taupe-600">{t.noMatch}</p>
            )}

            <ul className="divide-y divide-cream-200">
              {filtered.slice(0, shown).map((r) => (
                <li key={r.id} className="py-6 first:pt-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2.5">
                      <Stars rating={r.rating} />
                      <span className="sr-only">{fmt(t.outOf, { rating: r.rating })}</span>
                    </span>
                    <time dateTime={r.createdAt} className="text-[12.5px] tabular-nums text-taupe-500">
                      {formatDate(r.createdAt, lang)}
                    </time>
                  </div>
                  <div dir={r.lang === "ar" ? "rtl" : r.lang === "en" ? "ltr" : undefined}>
                    <h3 className="mt-3 text-[16px] font-semibold tracking-tight">{r.title}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-cocoa-800">{r.body}</p>
                  </div>
                  <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-taupe-600">
                    <span className="font-medium text-cocoa-900">{r.authorName}</span>
                    {r.verifiedBuyer && (
                      <span className="inline-flex items-center gap-1 text-[#3f6b3e]">
                        <BadgeCheck className="size-3.5" strokeWidth={2} aria-hidden />
                        {t.verified}
                      </span>
                    )}
                    {r.skinType && <span>{fmt(t.skinLabel, { type: skinLabel(r.skinType) })}</span>}
                  </p>
                </li>
              ))}
            </ul>
            {filtered.length > shown && (
              <Button variant="outline" className="mt-4" onClick={() => setShown((n) => n + PAGE)}>
                {t.showMore}
              </Button>
            )}
          </div>
        </div>
      </div>

      {writing && <ReviewDialog product={product} onClose={() => setWriting(false)} />}
    </section>
  );
}

type FormErrors = Partial<Record<"rating" | "name" | "title" | "body", string>>;

function ReviewDialog({ product, onClose }: { product: Product; onClose: () => void }) {
  const { m, fmt, lang } = useT();
  const t = m.reviews;
  const titleId = useId();
  const uid = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [rating, setRating] = useState<ReviewRating | 0>(0);
  const [hover, setHover] = useState(0);
  const [name, setName] = useState("");
  const [skinType, setSkinType] = useState<SkinType | "">("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const submit = async () => {
    const e: FormErrors = {};
    if (!rating) e.rating = t.errRating;
    if (!name.trim()) e.name = t.errName;
    if (!title.trim()) e.title = t.errTitle;
    if (body.trim().length < 20) e.body = t.errBody;
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await reviewService.submitReview({
        productId: product.id,
        authorName: name,
        skinType: skinType || undefined,
        rating: rating as ReviewRating,
        title,
        body,
        lang,
      });
      setDone(true);
    } finally {
      setBusy(false);
    }
  };

  const input = (error?: string) =>
    cn(
      "w-full rounded-xl border bg-white px-3.5 text-sm text-cocoa-900 outline-none transition-colors placeholder:text-taupe-500 focus:border-cocoa-900",
      error ? "border-sale" : "border-cream-200",
    );
  const err = (msg?: string, id?: string) =>
    msg && (
      <p id={id} className="mt-1 text-xs text-sale">
        {msg}
      </p>
    );

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-cocoa-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[92vh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl animate-page-in sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6">
          <div>
            <h2 id={titleId} className="text-[20px] font-semibold tracking-tight">
              {done ? t.thanksTitle : fmt(t.formTitle, { name: product.name })}
            </h2>
            {!done && <p className="mt-1 text-[13px] text-taupe-600">{t.formLead}</p>}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="grid size-9 shrink-0 place-items-center rounded-full border border-cream-200 hover:bg-cream-100"
          >
            <X className="size-4" />
          </button>
        </div>

        {done ? (
          <div className="px-6 pt-3 pb-6">
            <p className="text-[15px] leading-relaxed text-taupe-600">{t.thanksBody}</p>
            <Button className="mt-6 w-full" onClick={onClose}>
              {t.done}
            </Button>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="grid gap-4 overflow-y-auto px-6 pt-5 pb-2">
              <fieldset>
                <legend className="text-[13px] font-medium">{t.yourRating}</legend>
                <div dir="ltr" className="mt-2 flex gap-1 rtl:justify-end" onMouseLeave={() => setHover(0)}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-label={fmt(t.rateN, { n })}
                      aria-pressed={rating === n}
                      onMouseEnter={() => setHover(n)}
                      onClick={() => {
                        setRating(n as ReviewRating);
                        setErrors((x) => ({ ...x, rating: undefined }));
                      }}
                      className="grid size-10 place-items-center rounded-full transition-colors hover:bg-cream-100"
                    >
                      <Star
                        className={cn(
                          "size-6 transition-colors",
                          n <= (hover || rating) ? "fill-cocoa-900 text-cocoa-900" : "fill-cream-200 text-cream-200",
                        )}
                        strokeWidth={1.5}
                      />
                    </button>
                  ))}
                </div>
                {err(errors.rating)}
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${uid}-name`} className="text-[13px] font-medium">
                    {t.name}
                  </label>
                  <input
                    id={`${uid}-name`}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.namePlaceholder}
                    aria-invalid={!!errors.name}
                    className={cn(input(errors.name), "mt-1.5 h-11")}
                  />
                  {err(errors.name)}
                </div>
                <div>
                  <label htmlFor={`${uid}-skin`} className="flex justify-between text-[13px] font-medium">
                    {t.skinType}
                    <span className="font-normal text-taupe-500">{t.skinOptional}</span>
                  </label>
                  <select
                    id={`${uid}-skin`}
                    value={skinType}
                    onChange={(e) => setSkinType(e.target.value as SkinType | "")}
                    className={cn(input(), "mt-1.5 h-11")}
                  >
                    <option value="">{t.preferNot}</option>
                    {SKIN_TYPES.map((s) => (
                      <option key={s} value={s}>
                        {facetText("skinTypes", lang).labels[s]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor={`${uid}-title`} className="text-[13px] font-medium">
                  {t.reviewTitle}
                </label>
                <input
                  id={`${uid}-title`}
                  value={title}
                  maxLength={90}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.titlePlaceholder}
                  aria-invalid={!!errors.title}
                  className={cn(input(errors.title), "mt-1.5 h-11")}
                />
                {err(errors.title)}
              </div>
              <div>
                <label htmlFor={`${uid}-body`} className="text-[13px] font-medium">
                  {t.body}
                </label>
                <textarea
                  id={`${uid}-body`}
                  rows={4}
                  value={body}
                  maxLength={1000}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={t.bodyPlaceholder}
                  aria-invalid={!!errors.body}
                  className={cn(input(errors.body), "mt-1.5 resize-y py-3 leading-relaxed")}
                />
                {err(errors.body)}
              </div>
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-cream-200 px-6 py-4 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={onClose}>
                {t.cancel}
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? t.submitting : t.submit}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
