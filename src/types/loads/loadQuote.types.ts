/** Hợp đồng POST /api/rating/quote (logictics_api RatingQuoteController). Số tiền là chuỗi thập phân. */
export interface LoadQuoteRequest {
  customerId: string;
  /** Ngày nghiệp vụ lấy hàng (YYYY-MM-DD) — backend dùng làm pricingDate. */
  pickupDate: string;
  currency: string;
  service?: string;
  originLatitude: number;
  originLongitude: number;
  destinationLatitude: number;
  destinationLongitude: number;
}

export interface LoadQuoteLine {
  componentType: "LINEHAUL" | "FSC" | "ACCESSORIAL" | string;
  sourceId: string | null;
  description: string;
  unroundedAmount: number | string;
  amount: number | string;
  currency: string;
}

export interface LoadQuoteRoute {
  provider: string;
  distanceMeters: number | string;
  durationSeconds: number;
  eligibleMiles: number | string;
}

export interface LoadQuote {
  quoteKind: "ESTIMATE";
  ruleId: string;
  ruleVersion: number;
  method: "FLAT" | "PER_MILE";
  baseRate: number | string;
  minimumCharge: number | string | null;
  maximumCharge: number | string | null;
  pricingDate: string;
  route: LoadQuoteRoute | null;
  lines: LoadQuoteLine[];
  subtotal: number | string;
  currency: string;
  currencyScale: number;
  taxAvailability: string;
  roundingPolicyCode: string;
  roundingPolicyVersion: number;
  calculatedAt: string;
  inputHash: string;
  resultHash: string;
}
