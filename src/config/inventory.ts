/**
 * Stock thresholds shared by the dashboard and the catalog service, so every
 * low-stock surface (Overview KPI and alerts, notifications, the products
 * filter and badges) counts the same products.
 */

/** At or below this many units a product needs restocking (sold-out products included). */
export const LOW_STOCK_THRESHOLD = 10;

/** At or below this many units a low-stock product is shown as critical. */
export const CRITICAL_STOCK_THRESHOLD = 5;

export const isLowStock = (units: number) => units <= LOW_STOCK_THRESHOLD;
export const isCriticalStock = (units: number) => units <= CRITICAL_STOCK_THRESHOLD;
