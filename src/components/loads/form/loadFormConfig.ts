/** Hằng số cấu hình form Load (tách khỏi file component để Fast Refresh hoạt động). */

/** Tiền tệ cước Load: chỉ VND (quyết định chủ dự án). */
export const LOAD_PRICING_CURRENCY = "VND";

/** Nguồn đơn hàng backend chấp nhận (LOADS_SOURCE). */
export const LOAD_SOURCE_OPTIONS = [
  { label: "Nhập tay", value: "MANUAL" },
  { label: "Cổng khách hàng", value: "CUSTOMER_PORTAL" },
  { label: "Trao đổi dữ liệu điện tử (EDI)", value: "EDI" },
  { label: "Kết nối API", value: "API" },
  { label: "Sàn vận tải", value: "LOAD_BOARD" },
  { label: "Sàn DAT", value: "DAT" },
  { label: "Sàn Truckstop", value: "TRUCKSTOP" },
];

export const LOAD_FORM_DEFAULTS = {
  isInProximity: false,
  deliveryCostCurrency: LOAD_PRICING_CURRENCY,
  isHazmat: false,
  status: "DRAFT",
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
