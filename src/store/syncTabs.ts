/**
 * Re-reads a persisted store when another tab writes its key, so storefront and
 * dashboard tabs stay in step without a reload.
 */
export function syncAcrossTabs(key: string, store: { persist: { rehydrate: () => unknown } }) {
  if (typeof window === "undefined") return;
  window.addEventListener("storage", (e) => {
    if (e.key === key) void store.persist.rehydrate();
  });
}
