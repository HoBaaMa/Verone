import { useMemo, useState } from "react";
import { BadgeCheck, Check, EyeOff, Search, Star, Trash2 } from "lucide-react";
import type { ProductReview, ReviewRating, ReviewStatus } from "@/types";
import { adminReviewService } from "@/services";
import { facetText } from "@/data/mock/taxonomy";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useAsync } from "@/lib/useAsync";
import { liveRating, useCatalogRecords } from "@/store/catalogStore";
import { useReviewRevision } from "@/store/reviewStore";
import { Card, FilterSelect } from "../components/ui";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useAdminT } from "../i18n";
import { formatDateTime } from "../lib";
import { toast } from "../toast";

type Tab = ReviewStatus | "all";
const TABS: Tab[] = ["all", "pending", "approved", "hidden"];

const STATUS_TONE: Record<ReviewStatus, string> = {
  pending: "bg-honey/12 text-[#9a6614] ring-honey/25",
  approved: "bg-sage/12 text-[#3f6b3e] ring-sage/25",
  hidden: "bg-cream-100 text-taupe-600 ring-cream-200",
};

function Stars({ rating }: { rating: number }) {
  return (
    <span dir="ltr" className="inline-flex gap-0.5" aria-label={`${rating}/5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cn("size-3.5", n <= rating ? "fill-honey text-honey" : "fill-cream-200 text-cream-200")} strokeWidth={1.5} />
      ))}
    </span>
  );
}

export default function AdminReviewsPage() {
  const { t, lang, fmt } = useAdminT();
  const r = t.reviews;
  const revision = useReviewRevision();
  const records = useCatalogRecords();
  const [tab, setTab] = useState<Tab>("pending");
  const [rating, setRating] = useState<"all" | `${ReviewRating}`>("all");
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<ProductReview | null>(null);

  const query = { status: tab, rating: rating === "all" ? undefined : (Number(rating) as ReviewRating), search };
  const { data: reviews } = useAsync(() => adminReviewService.listReviews(query), [JSON.stringify(query), revision]);
  const { data: counts } = useAsync(() => adminReviewService.getStatusCounts(), [revision]);
  const products = useMemo(() => new Map(records.map((p) => [p.id, p])), [records]);

  const act = async (review: ProductReview, status: ReviewStatus) => {
    await adminReviewService.setReviewStatus(review.id, status);
    toast(status === "approved" ? r.approvedToast : r.hiddenToast);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[32px] font-medium leading-tight tracking-[-0.04em] text-cocoa-900">{r.title}</h1>
        <p className="mt-1 text-[14px] text-taupe-600">{r.lead}</p>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto border-b border-cream-200 [scrollbar-width:none]">
          <div role="tablist" className="flex min-w-max gap-1 px-3 pt-2 sm:px-4">
            {TABS.map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={tab === s}
                onClick={() => setTab(s)}
                className={cn(
                  "relative flex h-11 items-center gap-2 px-3 text-[13.5px] font-medium transition-colors",
                  tab === s ? "text-cocoa-900" : "text-taupe-600 hover:text-cocoa-900",
                )}
              >
                {r[s]}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-px text-[11px] font-semibold tabular-nums",
                    tab === s
                      ? "bg-cocoa-900 text-white"
                      : s === "pending" && (counts?.pending ?? 0) > 0
                        ? "bg-honey/15 text-[#9a6614]"
                        : "bg-cream-100 text-taupe-600",
                  )}
                >
                  {counts?.[s] ?? 0}
                </span>
                {tab === s && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-cocoa-900" />}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 px-4 py-4 sm:px-5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-taupe-500" strokeWidth={1.75} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={r.search}
              aria-label={r.search}
              className="h-10 w-full rounded-full border border-cream-200 bg-cream-50 ps-10 pe-4 text-[13.5px] text-cocoa-900 outline-none placeholder:text-taupe-500 focus:border-sand-400 focus:bg-white"
            />
          </div>
          <FilterSelect
            label={r.rating}
            value={rating}
            onChange={setRating}
            options={[
              { value: "all", label: r.allRatings },
              ...([5, 4, 3, 2, 1] as const).map((n) => ({ value: `${n}` as const, label: fmt(r.stars, { n }) })),
            ]}
          />
        </div>

        {reviews && reviews.length === 0 ? (
          <p className="border-t border-cream-200 px-6 py-16 text-center text-[14px] text-taupe-600">{r.empty}</p>
        ) : (
          <ul className="divide-y divide-cream-200 border-t border-cream-200">
            {(reviews ?? []).map((review) => {
              const product = products.get(review.productId);
              const name = product ? product.translations[lang].name || product.translations.en.name : review.productId;
              const live = liveRating(review.productId);
              return (
                <li key={review.id} className={cn("grid gap-4 px-4 py-5 sm:px-5 lg:grid-cols-[220px_minmax(0,1fr)_auto]", review.status === "pending" && "bg-honey/[0.04]")}>
                  <div className="flex items-start gap-3">
                    {product?.images[0] && (
                      <img src={product.images[0].url} alt="" className="size-12 shrink-0 rounded-xl border border-cream-200 bg-cream-50 object-cover" />
                    )}
                    <div className="min-w-0">
                      {product ? (
                        <Link to={`/admin/products/${product.id}/edit`} className="line-clamp-2 text-[13px] font-medium text-cocoa-900 hover:underline">
                          {name}
                        </Link>
                      ) : (
                        <p className="text-[13px] text-taupe-500">{name}</p>
                      )}
                      <p className="mt-0.5 text-[11.5px] tabular-nums text-taupe-500">
                        {fmt(r.productRating, { rating: live.rating.toFixed(1), n: live.reviewCount })}
                      </p>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Stars rating={review.rating} />
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset", STATUS_TONE[review.status])}>
                        {r[review.status]}
                      </span>
                      <span className="text-[12px] tabular-nums text-taupe-500">{formatDateTime(review.createdAt, lang)}</span>
                    </div>
                    <div dir={review.lang === "ar" ? "rtl" : review.lang === "en" ? "ltr" : undefined}>
                      <p className="mt-2 text-[14px] font-semibold text-cocoa-900">{review.title}</p>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-taupe-600">{review.body}</p>
                    </div>
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-taupe-500">
                      <span className="font-medium text-cocoa-900">{review.authorName}</span>
                      {review.verifiedBuyer && (
                        <span className="inline-flex items-center gap-1 text-[#3f6b3e]">
                          <BadgeCheck className="size-3.5" aria-hidden />
                          {r.verified}
                        </span>
                      )}
                      {review.skinType && <span>{fmt(r.skin, { type: facetText("skinTypes", lang).labels[review.skinType] })}</span>}
                    </p>
                  </div>
                  <div className="flex items-start gap-1.5 lg:flex-col lg:items-stretch">
                    {review.status !== "approved" && (
                      <button
                        type="button"
                        onClick={() => void act(review, "approved")}
                        className="flex h-9 items-center justify-center gap-1.5 rounded-full bg-cocoa-900 px-3.5 text-[12.5px] font-medium text-white hover:bg-cocoa-700"
                      >
                        <Check className="size-3.5" strokeWidth={2.25} />
                        {r.approve}
                      </button>
                    )}
                    {review.status !== "hidden" && (
                      <button
                        type="button"
                        onClick={() => void act(review, "hidden")}
                        className="flex h-9 items-center justify-center gap-1.5 rounded-full border border-cream-200 px-3.5 text-[12.5px] font-medium text-cocoa-900 hover:bg-cream-100"
                      >
                        <EyeOff className="size-3.5" strokeWidth={1.75} />
                        {r.hide}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleting(review)}
                      className="flex h-9 items-center justify-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium text-taupe-600 hover:bg-sale/10 hover:text-[#b8343a]"
                    >
                      <Trash2 className="size-3.5" strokeWidth={1.75} />
                      {r.delete}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <ConfirmDialog
        open={!!deleting}
        title={r.deleteTitle}
        body={r.deleteBody}
        confirmLabel={r.delete}
        onConfirm={() => {
          if (deleting) void adminReviewService.deleteReview(deleting.id).then(() => toast(r.deletedToast));
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
