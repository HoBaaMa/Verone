import type { SkinType } from "./product";

export type ReviewStatus = "pending" | "approved" | "hidden";
export type ReviewRating = 1 | 2 | 3 | 4 | 5;

export interface ProductReview {
  id: string;
  productId: string;
  authorName: string;
  skinType?: SkinType;
  rating: ReviewRating;
  title: string;
  body: string;
  /** Language the review was written in, for text direction. */
  lang?: "en" | "ar";
  verifiedBuyer: boolean;
  status: ReviewStatus;
  createdAt: string;
}

export interface SubmitReviewRequest {
  productId: string;
  authorName: string;
  skinType?: SkinType;
  rating: ReviewRating;
  title: string;
  body: string;
  lang: "en" | "ar";
}

/** Approved-review aggregate for one product. */
export interface ReviewSummary {
  average: number;
  count: number;
  /** Count per star, index 0 = 1★ … index 4 = 5★. */
  histogram: [number, number, number, number, number];
}

export interface AdminReviewQuery {
  status?: ReviewStatus | "all";
  rating?: ReviewRating;
  search?: string;
}
