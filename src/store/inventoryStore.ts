import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { products } from "@/data/mock/products";
import type { StockShortage } from "@/types";

/** At or below this many units a SKU counts as low stock. */
export const LOW_STOCK_THRESHOLD = 12;

/** A few SKUs start low so the restock workflow has something to show. */
const LOW_SEED: Record<string, number> = {
  "p-003": 4,
  "p-007": 9,
  "p-011": 2,
  "p-016": 7,
  "p-022": 11,
  "p-027": 5,
};

const seedStock = (): Record<string, number> =>
  Object.fromEntries(products.map((p, i) => [p.id, LOW_SEED[p.id] ?? 24 + ((i * 37) % 120)]));

interface InventoryState {
  /** Units on hand per product id. */
  stock: Record<string, number>;
  restock: (productId: string, units: number) => void;
  setStock: (productId: string, units: number) => void;
  /** Applies signed unit changes in one update: negative sells, positive returns. */
  adjust: (lines: Array<{ productId: string; quantity: number }>, sign: 1 | -1) => void;
  /** Restores seeded stock levels (demo catalog reset). */
  reset: () => void;
}

/**
 * Units on hand, managed from the admin dashboard and shared with the
 * storefront: a product at zero units shows as out of stock.
 */
export const useInventoryStore = create<InventoryState>()(
  persist(
    (set) => ({
      stock: seedStock(),
      restock: (productId, units) =>
        set((s) => ({
          stock: { ...s.stock, [productId]: Math.max(0, (s.stock[productId] ?? 0) + units) },
        })),
      setStock: (productId, units) =>
        set((s) => ({ stock: { ...s.stock, [productId]: Math.max(0, Math.round(units)) } })),
      adjust: (lines, sign) =>
        set((s) => {
          const stock = { ...s.stock };
          for (const { productId, quantity } of lines) {
            if (!(productId in stock)) continue;
            stock[productId] = Math.max(0, stock[productId] + sign * quantity);
          }
          return { stock };
        }),
      reset: () => set({ stock: seedStock() }),
    }),
    {
      name: "verone-inventory",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // New catalog products get seeded stock; saved counts win.
      merge: (persisted, current) => ({
        ...current,
        stock: { ...current.stock, ...((persisted as Partial<InventoryState>)?.stock ?? {}) },
      }),
    },
  ),
);

/** Units on hand, read outside React (services). Unknown products are treated as stocked. */
export const unitsOnHand = (productId: string) =>
  useInventoryStore.getState().stock[productId] ?? Infinity;

/** Lines asking for more units than are on hand. */
export const stockShortages = (
  lines: Array<{ productId: string; quantity: number }>,
  stock = useInventoryStore.getState().stock,
): StockShortage[] =>
  lines.flatMap(({ productId, quantity }) => {
    const available = stock[productId] ?? Infinity;
    return quantity > available ? [{ productId, requested: quantity, available }] : [];
  });

/**
 * Stock snapshot for catalog reads: use as a dependency so product lists and
 * pages refetch when units change (checkout, cancellations, restocks).
 */
export const useStockSnapshot = () => useInventoryStore((s) => s.stock);

// Keep other tabs (storefront ↔ admin) in step without a reload.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === "verone-inventory") void useInventoryStore.persist.rehydrate();
  });
}
