import type { Lang } from "@/i18n/config";
import type {
  AdminReviewQuery,
  Brand,
  ConcernTileRecord,
  Coupon,
  CouponCheck,
  CurrencyCode,
  HeroSlideRecord,
  LandingContent,
  ProductReview,
  ReviewStatus,
  ReviewSummary,
  SubmitReviewRequest,
  TickerMessage,
  UpsertBrandRequest,
  UpsertCouponRequest,
  AdminProduct,
  AdminProductQuery,
  Article,
  BulkProductPatch,
  Category,
  ConcernTile,
  HeroSlide,
  Order,
  PlaceOrderRequest,
  PagedResult,
  PressMention,
  Product,
  ProductFacets,
  ProductQuery,
  SignInRequest,
  SignUpRequest,
  UpsertProductRequest,
  User,
} from "@/types";

/**
 * Service contracts consumed by hooks and pages. Implementations can be
 * swapped (mock → HTTP) in `services/index.ts` without touching UI code.
 * `lang` maps to the API's `Accept-Language`; content comes back translated.
 */
export interface ProductService {
  getProducts(query?: ProductQuery): Promise<PagedResult<Product>>;
  getProductBySlug(slug: string, lang?: Lang): Promise<Product | null>;
  getFacets(query?: ProductQuery): Promise<ProductFacets>;
  getRelatedProducts(slug: string, limit?: number, lang?: Lang): Promise<Product[]>;
  /** Returns matching products in the order of the given ids; unknown ids are skipped. */
  getProductsByIds(ids: string[], lang?: Lang): Promise<Product[]>;
}

export interface CategoryService {
  getCategories(lang?: Lang): Promise<Category[]>;
  getCategoryBySlug(slug: string, lang?: Lang): Promise<Category | null>;
}

export interface ArticleService {
  getArticles(limit?: number, lang?: Lang): Promise<Article[]>;
  getArticleBySlug(slug: string, lang?: Lang): Promise<Article | null>;
}

export interface PressService {
  getPressMentions(): Promise<PressMention[]>;
}

/** Merchandised marketing content (hero slides, campaigns). */
export interface ContentService {
  /** Active banners in display order. */
  getHeroSlides(lang?: Lang): Promise<HeroSlide[]>;
  getConcernTiles(lang?: Lang): Promise<ConcernTile[]>;
  /** Announcements for the scrolling deals ticker. */
  getTickerMessages(lang?: Lang): Promise<string[]>;
}

/**
 * Authentication. Rejects with `AuthError` for expected failures. The HTTP
 * implementation will exchange credentials for a session/token with the API.
 */
export interface AuthService {
  signIn(request: SignInRequest): Promise<User>;
  signUp(request: SignUpRequest): Promise<User>;
  /** Always resolves, so the UI never reveals whether an account exists. */
  requestPasswordReset(identifier: string): Promise<void>;
  signOut(): Promise<void>;
}

/** Order placement. The HTTP implementation will create a payment intent and order server-side. */
export interface OrderService {
  placeOrder(request: PlaceOrderRequest): Promise<Order>;
  getOrder(number: string): Promise<Order | null>;
}

/**
 * Catalog management for the dashboard. Writes are visible to `ProductService`
 * immediately. The HTTP implementation maps to `/api/admin/products`.
 */
export interface AdminProductService {
  listAdminProducts(query?: AdminProductQuery): Promise<PagedResult<AdminProduct>>;
  getAdminProduct(id: string): Promise<AdminProduct | null>;
  /** Rejects with `ProductError` (`slug_taken`) when the slug is already used. */
  createProduct(input: UpsertProductRequest): Promise<AdminProduct>;
  updateProduct(id: string, input: UpsertProductRequest): Promise<AdminProduct>;
  deleteProduct(id: string): Promise<void>;
  bulkUpdateProducts(ids: string[], patch: BulkProductPatch): Promise<void>;
  bulkDeleteProducts(ids: string[]): Promise<void>;
  /** Every brand in use or configured, for pickers and filters. */
  listBrands(): Promise<string[]>;
  /** Restores the seeded demo catalog and stock levels. */
  resetCatalog(): Promise<void>;
}

/** Storefront brand directory and landing pages. Only active brands are returned. */
export interface BrandService {
  getBrands(): Promise<Brand[]>;
  getBrandBySlug(slug: string): Promise<Brand | null>;
}

/** Brand management. Renaming a brand renames it on its products. */
export interface AdminBrandService {
  listBrands(): Promise<Brand[]>;
  /** Products per brand name. */
  getProductCounts(): Promise<Record<string, number>>;
  /** Rejects with `BrandError` (`slug_taken`, `name_taken`). */
  createBrand(input: UpsertBrandRequest): Promise<Brand>;
  updateBrand(id: string, input: UpsertBrandRequest): Promise<Brand>;
  /**
   * Rejects with `BrandError` (`has_products`) while products still use the brand,
   * unless `reassignTo` names another brand to move them to first.
   */
  deleteBrand(id: string, options?: { reassignTo?: string }): Promise<void>;
}

export interface CouponService {
  /** Checks a code against a cart subtotal; never throws for an unusable code. */
  validateCoupon(code: string, cart: { subtotal: number; currency: CurrencyCode }): Promise<CouponCheck>;
}

export interface AdminCouponService {
  listCoupons(): Promise<Coupon[]>;
  /** Rejects with `CouponError` (`code_taken`) for a duplicate code. */
  createCoupon(input: UpsertCouponRequest): Promise<Coupon>;
  updateCoupon(id: string, input: UpsertCouponRequest): Promise<Coupon>;
  setCouponActive(id: string, active: boolean): Promise<void>;
  deleteCoupon(id: string): Promise<void>;
}

export interface ReviewService {
  /** Approved reviews, newest first. */
  getReviews(productId: string): Promise<ProductReview[]>;
  getReviewSummary(productId: string): Promise<ReviewSummary>;
  /** New reviews wait for moderation (`status: "pending"`). */
  submitReview(request: SubmitReviewRequest): Promise<ProductReview>;
}

export interface AdminReviewService {
  listReviews(query?: AdminReviewQuery): Promise<ProductReview[]>;
  getStatusCounts(): Promise<Record<ReviewStatus | "all", number>>;
  setReviewStatus(id: string, status: ReviewStatus): Promise<void>;
  deleteReview(id: string): Promise<void>;
}

export interface MerchandisingContent {
  hero: HeroSlideRecord[];
  tiles: ConcernTileRecord[];
  ticker: TickerMessage[];
  /** Landing copy keyed `collection:<id>` or `category:<slug>`. */
  landings: Record<string, LandingContent>;
}

/** Homepage merchandising and landing copy, edited in the dashboard. */
export interface AdminContentService {
  getContent(): Promise<MerchandisingContent>;
  saveHeroSlides(slides: HeroSlideRecord[]): Promise<void>;
  saveConcernTiles(tiles: ConcernTileRecord[]): Promise<void>;
  saveTicker(messages: TickerMessage[]): Promise<void>;
  saveLanding(key: string, content: LandingContent): Promise<void>;
}

/** Portfolio helper: restores every seeded dataset (orders are kept). */
export interface DemoDataService {
  resetAllDemoData(): Promise<void>;
}
