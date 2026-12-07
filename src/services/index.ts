import type {
  AdminBrandService,
  AdminContentService,
  AdminCouponService,
  AdminReviewService,
  BrandService,
  CouponService,
  DemoDataService,
  ReviewService,
  AdminProductService,
  ArticleService,
  AuthService,
  CategoryService,
  ContentService,
  PressService,
  OrderService,
  ProductService,
} from "./contracts";
import { mockAdminProductService } from "./mock/mockAdminProductService";
import { mockArticleService } from "./mock/mockArticleService";
import { mockAuthService } from "./mock/mockAuthService";
import { mockCategoryService } from "./mock/mockCategoryService";
import {
  mockAdminContentService,
  mockContentService,
  mockDemoDataService,
} from "./mock/mockContentService";
import { mockAdminBrandService, mockBrandService } from "./mock/mockBrandService";
import { mockAdminCouponService, mockCouponService } from "./mock/mockCouponService";
import { mockAdminReviewService, mockReviewService } from "./mock/mockReviewService";
import { mockOrderService } from "./mock/mockOrderService";
import { mockPressService } from "./mock/mockPressService";
import { mockProductService } from "./mock/mockProductService";

/**
 * Composition root for data access. To connect the ASP.NET Core API, add
 * `services/http/*` implementations of the same contracts and export them here.
 */
export const productService: ProductService = mockProductService;
export const categoryService: CategoryService = mockCategoryService;
export const articleService: ArticleService = mockArticleService;
export const pressService: PressService = mockPressService;
export const contentService: ContentService = mockContentService;
export const authService: AuthService = mockAuthService;
export const orderService: OrderService = mockOrderService;
export const adminProductService: AdminProductService = mockAdminProductService;
export const brandService: BrandService = mockBrandService;
export const adminBrandService: AdminBrandService = mockAdminBrandService;
export const couponService: CouponService = mockCouponService;
export const adminCouponService: AdminCouponService = mockAdminCouponService;
export const reviewService: ReviewService = mockReviewService;
export const adminReviewService: AdminReviewService = mockAdminReviewService;
export const adminContentService: AdminContentService = mockAdminContentService;
export const demoDataService: DemoDataService = mockDemoDataService;

export type {
  AdminProductService,
  ArticleService,
  AuthService,
  CategoryService,
  ContentService,
  OrderService,
  PressService,
  ProductService,
} from "./contracts";
