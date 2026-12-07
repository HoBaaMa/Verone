import {
  ProductError,
  type AdminProduct,
  type AdminProductQuery,
  type AdminProductSort,
  type UpsertProductRequest,
} from "@/types";
import type { AdminProductService } from "../contracts";
import { useBrandStore } from "@/store/brandStore";
import { isLowStock } from "@/config/inventory";
import { inCollection } from "@/config/collections";
import { discountPercent } from "@/lib/pricing";
import {
  catalogRecords,
  liveRating,
  toProduct,
  useCatalogStore,
  type CatalogRecord,
} from "@/store/catalogStore";
import { useInventoryStore } from "@/store/inventoryStore";
import { withLatency } from "./latency";

const unitsOf = (id: string) => useInventoryStore.getState().stock[id] ?? 0;
const withStock = (r: CatalogRecord): AdminProduct => ({
  ...r,
  ...liveRating(r.id),
  stock: unitsOf(r.id),
});
const findRecord = (id: string) => catalogRecords().find((r) => r.id === id);

const sorters: Record<AdminProductSort, (a: AdminProduct, b: AdminProduct) => number> = {
  updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
  "best-selling": (a, b) => b.popularity - a.popularity,
  "price-asc": (a, b) => a.prices.USD.price - b.prices.USD.price,
  "price-desc": (a, b) => b.prices.USD.price - a.prices.USD.price,
  "stock-asc": (a, b) => a.stock - b.stock,
};

function matches(p: AdminProduct, q: AdminProductQuery) {
  const term = q.search?.trim().toLowerCase();
  if (
    term &&
    ![p.translations.en.name, p.translations.ar.name, p.slug, p.id, p.brand].some((v) =>
      v.toLowerCase().includes(term),
    )
  )
    return false;
  if (q.brand && p.brand !== q.brand) return false;
  if (q.collection && !inCollection(toProduct(p), q.collection)) return false;
  const available = p.inStock && p.stock > 0;
  if (q.stock === "in" && !available) return false;
  if (q.stock === "low" && !isLowStock(p.stock)) return false;
  if (q.stock === "out" && available) return false;
  if (q.merch === "sale" && discountPercent(p.prices.USD) === 0) return false;
  if (q.merch === "best-seller" && !p.isBestSeller) return false;
  if (q.merch === "new" && !p.isNew) return false;
  return true;
}

/** Slugs are unique across the catalog. */
function assertSlugFree(slug: string, exceptId?: string) {
  if (catalogRecords().some((r) => r.slug === slug && r.id !== exceptId))
    throw new ProductError("slug_taken", `The URL slug "${slug}" is already in use.`);
}

/** Splits the request into the persisted record and units on hand. */
function write(record: CatalogRecord, stock: number) {
  useCatalogStore.getState().save(record);
  useInventoryStore.getState().setStock(record.id, stock);
}

export const mockAdminProductService: AdminProductService = {
  async listAdminProducts(query = {}) {
    const all = catalogRecords()
      .map(withStock)
      .filter((p) => matches(p, query))
      .sort(sorters[query.sort ?? "updated"]);
    const pageSize = query.pageSize ?? all.length;
    const page = query.page ?? 1;
    return withLatency(
      { items: all.slice((page - 1) * pageSize, page * pageSize), total: all.length, page, pageSize },
      120,
    );
  },

  async getAdminProduct(id) {
    const record = findRecord(id);
    return withLatency(record ? withStock(record) : null, 120);
  },

  async createProduct({ stock, ...input }) {
    assertSlugFree(input.slug);
    const now = new Date().toISOString();
    const record: CatalogRecord = {
      ...input,
      id: `p-${Date.now().toString(36)}`,
      rating: 0,
      reviewCount: 0,
      popularity: 0,
      createdAt: now,
      updatedAt: now,
    };
    write(record, stock);
    return withLatency(withStock(record), 300);
  },

  async updateProduct(id, { stock, ...input }) {
    const current = findRecord(id);
    if (!current) throw new ProductError("not_found", "Product not found.");
    assertSlugFree(input.slug, id);
    const record: CatalogRecord = { ...current, ...input, updatedAt: new Date().toISOString() };
    write(record, stock);
    return withLatency(withStock(record), 300);
  },

  async deleteProduct(id) {
    useCatalogStore.getState().remove([id]);
    return withLatency(undefined, 200);
  },

  async bulkDeleteProducts(ids) {
    useCatalogStore.getState().remove(ids);
    return withLatency(undefined, 200);
  },

  async bulkUpdateProducts(ids, { stock, ...flags }) {
    const now = new Date().toISOString();
    const { save } = useCatalogStore.getState();
    for (const id of ids) {
      const current = findRecord(id);
      if (!current) continue;
      if (Object.keys(flags).length) save({ ...current, ...flags, updatedAt: now });
      if (stock !== undefined) useInventoryStore.getState().setStock(id, stock);
    }
    return withLatency(undefined, 150);
  },

  async listBrands() {
    const names = new Set([
      ...useBrandStore.getState().brands.map((b) => b.name),
      ...catalogRecords().map((r) => r.brand),
    ]);
    return withLatency([...names].sort((a, b) => a.localeCompare(b)), 0);
  },

  async resetCatalog() {
    useCatalogStore.getState().reset();
    useInventoryStore.getState().reset();
    return withLatency(undefined, 300);
  },
};

