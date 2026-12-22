/** Hằng số cấu hình form Load (tách khỏi file component để Fast Refresh hoạt động). */

/** Tiền tệ cước Load: chỉ VND (quyết định chủ dự án). */
export const LOAD_PRICING_CURRENCY = "VND";

export const LOAD_FORM_DEFAULTS = {
  isInProximity: false,
  deliveryCostCurrency: LOAD_PRICING_CURRENCY,
  isHazmat: false,
  status: "draft",
  type: "STANDARD",
  source: "MANUAL",
  originAddressCountry: "Việt Nam",
  destinationAddressCountry: "Việt Nam",
} as const;

const stopFields = (address: string, location: string, date: string) => [
  `${address}Line1`, `${address}City`, `${address}State`, `${address}ZipCode`, `${address}Country`,
  `${location}Latitude`, `${location}Longitude`, date,
];

/** Field mỗi bước wizard phải hợp lệ trước khi sang bước sau. */
export const LOAD_STEP_FIELDS: string[][] = [
  [
    "name", "customerId",
    ...stopFields("originAddress", "originLocation", "requestedPickupDate"),
    ...stopFields("destinationAddress", "destinationLocation", "requestedDeliveryDate"),
  ],
  ["weightKg", "volumeM3", "isHazmat", "hazmatClass", "unNumber"],
  ["type", "deliveryCostAmount", "distanceKm", "priceOverrideReason"],
];
