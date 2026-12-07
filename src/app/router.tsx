import { lazy, Suspense, type ReactNode } from "react";
import { createBrowserRouter, type RouteObject } from "react-router";
import { RootLayout } from "@/components/layout/RootLayout";
import HomePage from "@/pages/HomePage";
import ShopPage from "@/pages/ShopPage";
import CategoryPage from "@/pages/CategoryPage";
import CartPage from "@/pages/CartPage";
import ProductPage from "@/pages/ProductPage";
import WishlistPage from "@/pages/WishlistPage";
import CheckoutPage from "@/pages/CheckoutPage";
import OrderConfirmationPage from "@/pages/OrderConfirmationPage";
import NotFoundPage from "@/pages/NotFoundPage";
import { PlannedPage } from "@/pages/PlannedPage";
import BrandPage from "@/pages/BrandPage";
import BrandsPage from "@/pages/BrandsPage";
import { AdminRouteSkeleton } from "@/features/admin/components/AdminRouteSkeleton";

/* Admin is code-split: storefront visitors never download dashboard code. */
const AdminLayout = lazy(() =>
  import("@/features/admin/components/AdminLayout").then((m) => ({ default: m.AdminLayout })),
);
const AdminLoginPage = lazy(() => import("@/features/admin/pages/AdminLoginPage"));
const AdminOverviewPage = lazy(() => import("@/features/admin/pages/AdminOverviewPage"));
const AdminOrdersPage = lazy(() => import("@/features/admin/pages/AdminOrdersPage"));
const AdminCustomersPage = lazy(() => import("@/features/admin/pages/AdminCustomersPage"));
const AdminBrandsPage = lazy(() => import("@/features/admin/pages/AdminBrandsPage"));
const AdminCollectionsPage = lazy(() => import("@/features/admin/pages/AdminCollectionsPage"));
const AdminContentPage = lazy(() => import("@/features/admin/pages/AdminContentPage"));
const AdminCouponsPage = lazy(() => import("@/features/admin/pages/AdminCouponsPage"));
const AdminReviewsPage = lazy(() => import("@/features/admin/pages/AdminReviewsPage"));
const AdminProductsPage = lazy(() => import("@/features/admin/pages/AdminProductsPage"));
const AdminProductEditorPage = lazy(() => import("@/features/admin/pages/AdminProductEditorPage"));

/** Full-screen fallback while the admin shell (or login) loads. */
const shell = (node: ReactNode) => (
  <Suspense fallback={<AdminRouteSkeleton variant="shell" />}>{node}</Suspense>
);
/** In-layout fallback while a dashboard page loads; the sidebar and top bar stay put. */
const page = (node: ReactNode) => (
  <Suspense fallback={<AdminRouteSkeleton />}>{node}</Suspense>
);

/** Every page, mounted at `/` (English) and `/ar` (Arabic). */
const routes: RouteObject[] = [
  { index: true, element: <HomePage /> },
  { path: "shop", element: <ShopPage /> },
  { path: "shop/:category", element: <CategoryPage /> },
  { path: "product/:slug", element: <ProductPage /> },
  { path: "cart", element: <CartPage /> },
  { path: "checkout", element: <CheckoutPage /> },
  { path: "checkout/confirmation/:orderNumber", element: <OrderConfirmationPage /> },
  { path: "wishlist", element: <WishlistPage /> },
  {
    path: "account",
    element: <PlannedPage page="account" />,
  },
  {
    path: "journal",
    element: <PlannedPage page="journal" />,
  },
  {
    path: "journal/:slug",
    element: <PlannedPage page="article" />,
  },
  {
    path: "about",
    element: <PlannedPage page="about" />,
  },
  { path: "brands", element: <BrandsPage /> },
  { path: "brands/:slug", element: <BrandPage /> },
  { path: "*", element: <NotFoundPage /> },
];

/** Admin dashboard, outside the storefront chrome; mounted at `/admin` and `/ar/admin`. */
const adminRoutes: RouteObject[] = [
  { path: "login", element: shell(<AdminLoginPage />) },
  {
    element: shell(<AdminLayout />),
    children: [
      { index: true, element: page(<AdminOverviewPage />) },
      { path: "orders", element: page(<AdminOrdersPage />) },
      { path: "customers", element: page(<AdminCustomersPage />) },
      { path: "products", element: page(<AdminProductsPage />) },
      { path: "products/new", element: page(<AdminProductEditorPage />) },
      { path: "products/:id/edit", element: page(<AdminProductEditorPage />) },
      { path: "brands", element: page(<AdminBrandsPage />) },
      { path: "collections", element: page(<AdminCollectionsPage />) },
      { path: "content", element: page(<AdminContentPage />) },
      { path: "coupons", element: page(<AdminCouponsPage />) },
      { path: "reviews", element: page(<AdminReviewsPage />) },
    ],
  },
];

export const router = createBrowserRouter(
  [
    { path: "admin", children: adminRoutes },
    { path: "ar/admin", children: adminRoutes },
    {
      element: <RootLayout />,
      children: [...routes, { path: "ar", children: routes }],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, "") || "/" },
);
