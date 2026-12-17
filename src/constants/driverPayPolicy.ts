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

export const REVENUE_BASES = ["INVOICE_SUBTOTAL"] as const;
