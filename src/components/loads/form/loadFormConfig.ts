/** Hằng số cấu hình form Load (tách khỏi file component để Fast Refresh hoạt động). */
import type { LoadGoodsRow } from "@/types/loads/loadItems.types";
import { EMPTY_GOODS_ROW } from "@/utils/loads/loadGoods";

/** Tiền tệ cước Load: chỉ VND (quyết định chủ dự án). */
export const LOAD_PRICING_CURRENCY = "VND";

/** Nguồn đơn hàng backend chấp nhận (LOADS_SOURCE). */
export const LOAD_SOURCE_CODES = ["MANUAL", "CUSTOMER_PORTAL", "EDI", "API", "LOAD_BOARD", "DAT", "TRUCKSTOP"] as const;

/** Loại đơn cho chọn mới; giá từng loại do bảng giá ở backend quyết định. */
export const LOAD_SERVICE_CODES = ["STANDARD", "EXPEDITED", "REEFER", "FLATBED"] as const;

/** Mọi mã loại đơn hợp lệ mà backend chấp nhận (gồm cả đơn cũ FTL, LTL, DRY_VAN). */
export const LOAD_KNOWN_TYPE_CODES = [...LOAD_SERVICE_CODES, "FTL", "LTL", "DRY_VAN"] as const;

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

export const loadCreateDefaults = (): Record<string, unknown> => ({
  ...LOAD_FORM_DEFAULTS,
  items: [{ ...EMPTY_GOODS_ROW }] satisfies LoadGoodsRow[],
});
