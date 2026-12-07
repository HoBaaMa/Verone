import type { ProductReview } from "@/types";
import type { AdminReviewService, ReviewService } from "../contracts";
import { reviewSummary, useReviewStore } from "@/store/reviewStore";
import { catalogRecords } from "@/store/catalogStore";
import { withLatency } from "./latency";

const reviews = () => useReviewStore.getState().reviews;

export const mockReviewService: ReviewService = {
  async getReviews(productId) {
    return withLatency(
      reviews().filter((r) => r.productId === productId && r.status === "approved"),
      120,
    );
  },
  async getReviewSummary(productId) {
    return withLatency(reviewSummary(productId), 0);
  },
  async submitReview(request) {
    const review: ProductReview = {
      ...request,
      authorName: request.authorName.trim(),
      title: request.title.trim(),
      body: request.body.trim(),
      id: `r-${Date.now().toString(36)}`,
      // The API would set this from the shopper's order history.
      verifiedBuyer: false,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    useReviewStore.getState().add(review);
    return withLatency(review, 500);
  },
};

export const mockAdminReviewService: AdminReviewService = {
  async listReviews(query = {}) {
    const term = query.search?.trim().toLowerCase();
    const names = term
      ? new Map(catalogRecords().map((r) => [r.id, `${r.translations.en.name} ${r.translations.ar.name}`.toLowerCase()]))
      : null;
    const list = reviews().filter(
      (r) =>
        (!query.status || query.status === "all" || r.status === query.status) &&
        (!query.rating || r.rating === query.rating) &&
        (!term ||
          [r.authorName, r.title, r.body].some((v) => v.toLowerCase().includes(term)) ||
          names?.get(r.productId)?.includes(term)),
    );
    return withLatency(list, 60);
  },
  async getStatusCounts() {
    const counts = { all: 0, pending: 0, approved: 0, hidden: 0 };
    for (const r of reviews()) {
      counts.all++;
      counts[r.status]++;
    }
    return withLatency(counts, 0);
  },
  async setReviewStatus(id, status) {
    useReviewStore.getState().setStatus(id, status);
    return withLatency(undefined, 80);
  },
  async deleteReview(id) {
    useReviewStore.getState().remove(id);
    return withLatency(undefined, 120);
  },
};
