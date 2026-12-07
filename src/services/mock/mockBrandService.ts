import { BrandError, type Brand } from "@/types";
import type { AdminBrandService, BrandService } from "../contracts";
import { useBrandStore } from "@/store/brandStore";
import { catalogRecords, useCatalogStore } from "@/store/catalogStore";
import { withLatency } from "./latency";

const all = () => useBrandStore.getState().brands;
const byName = (a: Brand, b: Brand) => a.name.localeCompare(b.name);

function productCounts() {
  const counts: Record<string, number> = {};
  for (const r of catalogRecords()) counts[r.brand] = (counts[r.brand] ?? 0) + 1;
  return counts;
}

/** Moves every product from one brand name to another. */
function renameOnProducts(from: string, to: string) {
  const { save } = useCatalogStore.getState();
  const now = new Date().toISOString();
  for (const r of catalogRecords()) if (r.brand === from) save({ ...r, brand: to, updatedAt: now });
}

function assertUnique(input: { slug: string; name: string }, exceptId?: string) {
  const others = all().filter((b) => b.id !== exceptId);
  if (others.some((b) => b.slug === input.slug))
    throw new BrandError("slug_taken", `The slug "${input.slug}" is already in use.`);
  if (others.some((b) => b.name.toLowerCase() === input.name.toLowerCase()))
    throw new BrandError("name_taken", `A brand named "${input.name}" already exists.`);
}

export const mockBrandService: BrandService = {
  async getBrands() {
    return withLatency(all().filter((b) => b.active).sort(byName), 0);
  },
  async getBrandBySlug(slug) {
    return withLatency(all().find((b) => b.slug === slug && b.active) ?? null, 0);
  },
};

export const mockAdminBrandService: AdminBrandService = {
  async listBrands() {
    return withLatency([...all()].sort(byName), 60);
  },
  async getProductCounts() {
    return withLatency(productCounts(), 0);
  },
  async createBrand(input) {
    assertUnique(input);
    const brand: Brand = { ...input, id: `b-${Date.now().toString(36)}` };
    useBrandStore.getState().save(brand);
    return withLatency(brand, 250);
  },
  async updateBrand(id, input) {
    const current = all().find((b) => b.id === id);
    if (!current) throw new BrandError("not_found", "Brand not found.");
    assertUnique(input, id);
    if (current.name !== input.name) renameOnProducts(current.name, input.name);
    const brand: Brand = { ...input, id };
    useBrandStore.getState().save(brand);
    return withLatency(brand, 250);
  },
  async deleteBrand(id, options) {
    const brand = all().find((b) => b.id === id);
    if (!brand) return;
    const count = productCounts()[brand.name] ?? 0;
    if (count > 0) {
      if (!options?.reassignTo)
        throw new BrandError("has_products", `${count} products still use ${brand.name}.`, count);
      renameOnProducts(brand.name, options.reassignTo);
    }
    useBrandStore.getState().remove(id);
    return withLatency(undefined, 200);
  },
};
