import type { LoadItemUnit } from "@/types/loads/loadItems.types";

export const LOAD_ITEMS_ENDPOINT = (loadId: string) => `/api/loads/${encodeURIComponent(loadId)}/items`;

/** Đơn vị đóng gói backend chấp nhận (LoadItemService.UNITS). */
export const LOAD_ITEM_UNITS: readonly LoadItemUnit[] = ["PALLET", "CARTON", "PIECE", "BAG", "DRUM", "CRATE", "ROLL", "OTHER"];
