# 🧴 Veroné

A premium bilingual skincare storefront built with React, Vite, and Tailwind CSS. Veroné combines an editorial shopping experience with a persistent cart, product discovery, checkout flow, and a code-split admin dashboard.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?logo=tailwindcss&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-5.1-443E38)
[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-verone--mauve.vercel.app-brightgreen?style=for-the-badge)](https://verone-mauve.vercel.app/)

---

## 📋 Table of Contents

- [✨ Features](#-features)
- [🏗️ Architecture](#️-architecture)
- [🧰 Technologies Used](#-technologies-used)
- [🚀 Getting Started](#-getting-started)
- [⚙️ Configuration](#️-configuration)
- [🌐 Routes](#-routes)
- [🛠️ Admin Dashboard](#️-admin-dashboard)
- [🧱 Project Structure](#-project-structure)
- [📦 Package Scripts](#-package-scripts)
- [🔌 Backend Integration](#-backend-integration)
- [🤝 Contributing](#-contributing)
- [📧 Contact](#-contact)

---

## ✨ Features

### Storefront

- **Premium product catalog**: Browse products, categories, collections, brands, and detailed product pages
- **Advanced filtering**: Filter catalog data by category, brand, price, skin concern, and other product facets
- **Persistent shopping cart**: Add, update, remove, and restore cart items through local storage
- **Wishlist**: Save preferred products across refreshes
- **Checkout flow**: Enter delivery details, review an order, apply coupons, and view order confirmation
- **Product reviews**: Submit reviews and display approved ratings and summaries
- **Brand discovery**: Explore brand directories and individual brand landing pages
- **Bilingual experience**: English routes at `/` and matching Arabic routes under `/ar`
- **Responsive design**: Tailwind CSS layouts for mobile, tablet, and desktop

### Admin Dashboard

- **Catalog management**: Create, edit, delete, bulk update, and reset products
- **Orders and customers**: View customer and order data
- **Brand management**: Create and edit brands with product reassignment support
- **Collections and coupons**: Manage collection content and promotional codes
- **Merchandising**: Edit hero slides, concern tiles, ticker messages, and landing content
- **Review moderation**: Approve, reject, or delete submitted reviews
- **Route-level code splitting**: The dashboard loads only when an admin route is requested

### Demo Limitations

The current repository uses local mock services and browser storage. Authentication, order placement, catalog writes, and dashboard updates are portfolio demos rather than production security or backend integrations.

Account, journal, and about routes are present, but their full experiences are currently planned placeholders.

---

## 🏗️ Architecture

```text
Verone/
├── src/
│   ├── app/             # Application router
│   ├── pages/           # Storefront route pages
│   ├── features/        # Storefront and admin feature modules
│   ├── components/      # Shared layout and UI components
│   ├── services/        # Service contracts and mock implementations
│   ├── store/           # Zustand application state
│   ├── data/            # Seed and mock catalog data
│   ├── i18n/            # English and Arabic navigation/messages
│   ├── types/           # Shared TypeScript models
│   └── lib/             # Shared utilities
├── public/              # Static assets
└── vite.config.ts       # Vite, Tailwind, aliases, and Figma Make plugins
```

**Design patterns:**

- Feature-oriented organization for storefront and admin functionality
- Service interfaces in `src/services/contracts.ts`
- Swappable service implementations composed in `src/services/index.ts`
- Zustand stores for cart, wishlist, locale, authentication, and dashboard state
- Lazy loading for the admin application
- Browser persistence for selected demo state

---

## 🧰 Technologies Used

| Technology | Version | Purpose |
|------------|---------|---------|
| React | 19.0 | UI framework |
| React DOM | 19.0 | Browser rendering |
| React Router | 8.5 | Route and navigation management |
| Vite | 8.1 | Development server and production bundling |
| TypeScript | 5.7 | Static typing |
| Tailwind CSS | 4.0 | Utility-first styling |
| Zustand | 5.1 | State management and persistence |
| Lucide React | 1.72 | Icon library |
| oxfmt | 0.76 | Source formatting |

---

## 🚀 Getting Started

### Prerequisites

- [Node.js 22](https://nodejs.org/)
- [pnpm 10.34.3](https://pnpm.io/) or a compatible pnpm release
- A modern browser

### Installation

1. **Clone the repository:**

   ```bash
   git clone https://github.com/HoBaaMa/Verone.git
   cd Verone
   ```

2. **Install dependencies:**

   ```bash
   corepack enable
   pnpm install
   ```

3. **Start the development server:**

   ```bash
   pnpm dev
   ```

4. **Open the application:**

   The Vite server uses `http://localhost:8443` by default. The port can be overridden with the `PORT` environment variable.

### Production Build

```bash
pnpm build
pnpm preview
```

---

## ⚙️ Configuration

The project uses Vite environment variables and site configuration in `.figma/make/site.json`.

| Setting | Description |
|---------|-------------|
| `PORT` | Development and preview server port, default `8443` |
| `FIGMA_DEV_SERVER_HOST` | Vite server host |
| `FIGMA_PUBLIC_URL` | Optional public base path used for deployed builds |
| `.figma/make/site.json` | Site title, description, language, icons, robots, and analytics metadata |

No backend URL or secret environment variable is currently required for the mock implementation.

---

## 🌐 Routes

### Storefront

| Route | Description |
|-------|-------------|
| `/` | English home page |
| `/shop` | Product catalog |
| `/shop/:category` | Category listing |
| `/product/:slug` | Product details |
| `/brands` | Brand directory |
| `/brands/:slug` | Brand landing page |
| `/cart` | Shopping cart |
| `/wishlist` | Saved products |
| `/checkout` | Checkout |
| `/checkout/confirmation/:orderNumber` | Order confirmation |

Arabic storefront routes are available under `/ar`, for example `/ar/shop` and `/ar/product/:slug`.

The `/account`, `/journal`, `/journal/:slug`, and `/about` routes currently show planned placeholders.

### Admin

| Route | Description |
|-------|-------------|
| `/admin/login` | Admin sign-in |
| `/admin` | Dashboard overview |
| `/admin/orders` | Order management |
| `/admin/customers` | Customer directory |
| `/admin/products` | Product management |
| `/admin/products/new` | Create a product |
| `/admin/products/:id/edit` | Edit a product |
| `/admin/brands` | Brand management |
| `/admin/collections` | Collection and landing content |
| `/admin/content` | Homepage merchandising |
| `/admin/coupons` | Coupon management |
| `/admin/reviews` | Review moderation |

Admin routes are also available under `/ar/admin`.

---

## 🛠️ Admin Dashboard

The demo admin login is available at `/admin/login`.

```text
Email: admin@verone.store
Password: verone2026
```

The credentials are intentionally visible demo credentials and are not production authentication. Admin session state is persisted in browser storage.

---

## 🧱 Project Structure

```text
src/
├── app/router.tsx                 # English, Arabic, and admin route definitions
├── pages/                         # Top-level storefront pages
├── features/
│   ├── account/                   # Account UI foundations
│   ├── admin/                     # Dashboard pages and components
│   ├── assistant/                 # Shopping assistant UI
│   ├── cart/                      # Cart UI
│   ├── catalog/                   # Catalog browsing
│   ├── checkout/                  # Checkout flow
│   ├── home/                      # Home and merchandising sections
│   ├── journal/                   # Planned editorial feature
│   ├── product/                   # Product detail components
│   └── wishlist/                  # Wishlist UI
├── services/
│   ├── contracts.ts               # Frontend data service interfaces
│   ├── index.ts                   # Active service composition
│   └── mock/                      # Local mock implementations
├── store/                         # Zustand stores
├── i18n/                          # Localization helpers and messages
├── types/                         # Domain models
└── data/mock/                     # Seed catalogs and demo content
```

---

## 📦 Package Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start the Vite development server |
| `pnpm build` | Create an optimized production build |
| `pnpm preview` | Preview the production build |
| `pnpm format` | Format source files with oxfmt |

---

## 🔌 Backend Integration

The application uses service contracts so UI code remains independent from the data source.

To connect ASP.NET Core or another API:

1. Add implementations of the interfaces in `src/services/contracts.ts`.
2. Create an HTTP service layer under `src/services/http/`.
3. Replace mock exports in `src/services/index.ts`.
4. Move demo credentials and authentication to server-backed security.
5. Replace browser-only order and admin persistence with real API calls.

Suggested API contract areas include:

- Products and catalog facets
- Categories and brands
- Orders and checkout
- Customers and authentication
- Coupons and reviews
- Homepage and landing content
- Admin product and content management

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m "Add amazing feature"`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📧 Contact

For questions or support, please open an issue on GitHub.
