/** Driver pay policy vocabularies accepted by the backend. */

export const PAY_METHODS = [
  "PER_MILE",
  "PER_LOAD",
  "PERCENT_REVENUE",
  "HOURLY",
  "DAILY",
  "FLAT_RATE",
] as const;

export const MILEAGE_BASES = [
  "ACTUAL_ALL_MILES",
  "PLANNED_ALL_MILES",
] as const;

/** `INVOICE_SUBTOTAL` là cách tính cũ, backend giữ lại cho chính sách đã có. */
export const REVENUE_BASES = [
  "PRIMARY_INVOICE_REVENUE",
  "NET_ELIGIBLE_REVENUE",
  "INVOICE_SUBTOTAL",
] as const;

/**
 * Đơn giá backend đọc cho từng phương thức và đơn vị nó tính trên đó. Lương theo phần trăm
 * doanh thu không có đơn giá nên không nằm ở đây.
 */
export const PAY_RATES = {
  PER_MILE: { field: "perMileRate", unit: "MILE" },
  PER_LOAD: { field: "perLoadRate", unit: "LOAD" },
  HOURLY: { field: "hourlyRate", unit: "HOUR" },
  DAILY: { field: "dailyRate", unit: "DAY" },
  FLAT_RATE: { field: "flatRate", unit: "PERIOD" },
} as const;
