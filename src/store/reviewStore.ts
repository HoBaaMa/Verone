import { useMemo } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ProductReview, ReviewStatus, ReviewSummary } from "@/types";
import { generateSeedReviews } from "@/data/mock/reviews";
import { syncAcrossTabs } from "./syncTabs";

interface ReviewState {
  reviews: ProductReview[];
  add: (review: ProductReview) => void;
  setStatus: (id: string, status: ReviewStatus) => void;
  remove: (id: string) => void;
  reset: () => void;
}

export const useReviewStore = create<ReviewState>()(
  persist(
    (set) => ({
      reviews: generateSeedReviews(),
      add: (review) => set((s) => ({ reviews: [review, ...s.reviews] })),
      setStatus: (id, status) =>
        set((s) => ({ reviews: s.reviews.map((r) => (r.id === id ? { ...r, status } : r)) })),
      remove: (id) => set((s) => ({ reviews: s.reviews.filter((r) => r.id !== id) })),
      reset: () => set({ reviews: generateSeedReviews() }),
    }),
    { name: "verone-reviews", version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

const EMPTY: ReviewSummary = { average: 0, count: 0, histogram: [0, 0, 0, 0, 0] };

let cache: { reviews: ProductReview[]; byProduct: Map<string, ReviewSummary> } | null = null;

/** Approved-review aggregates per product, recomputed only when reviews change. */
export function reviewSummaries(): Map<string, ReviewSummary> {
  const { reviews } = useReviewStore.getState();
  if (cache?.reviews === reviews) return cache.byProduct;
  const byProduct = new Map<string, ReviewSummary>();
  for (const r of reviews) {
    if (r.status !== "approved") continue;
    const s = byProduct.get(r.productId) ?? { average: 0, count: 0, histogram: [0, 0, 0, 0, 0] };
    s.histogram[r.rating - 1]++;
    s.average = (s.average * s.count + r.rating) / (s.count + 1);
    s.count++;
    byProduct.set(r.productId, s);
  }
  cache = { reviews, byProduct };
  return byProduct;
}

export const reviewSummary = (productId: string) => reviewSummaries().get(productId) ?? EMPTY;

/** Reviews as a dependency: changes on submit, approve, hide or delete. */
export const useReviewRevision = () => useReviewStore((s) => s.reviews);

export function useReviewSummary(productId: string) {
  const reviews = useReviewStore((s) => s.reviews);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => reviewSummary(productId), [reviews, productId]);
}

syncAcrossTabs("verone-reviews", useReviewStore);
