/** Admin-wide settings. Thresholds live in `@/config/inventory` because the catalog service applies them too. */
export {
  CRITICAL_STOCK_THRESHOLD,
  isCriticalStock,
  isLowStock,
  LOW_STOCK_THRESHOLD,
} from "@/config/inventory";
