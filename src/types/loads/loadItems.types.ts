/** Dòng hàng hóa của Load (GET/PUT /api/loads/{id}/items); số đo theo đơn vị API: lbs, ft³. */
export type LoadItemUnit = "PALLET" | "CARTON" | "PIECE" | "BAG" | "DRUM" | "CRATE" | "ROLL" | "OTHER";

export interface LoadItemView {
  id: string;
  lineNo: number;
  description: string;
  sku?: string | null;
  quantity: number;
  unit: LoadItemUnit;
  weightLbs?: number | null;
  volumeCuft?: number | null;
}

export interface LoadItemsView {
  loadId: string;
  items: LoadItemView[];
  totalWeightLbs?: number | null;
  totalVolumeCuft?: number | null;
  loadWeightLbs?: number | null;
  loadVolumeCuft?: number | null;
}

export interface LoadItemRequest {
  description: string;
  sku?: string | null;
  quantity: number;
  unit: LoadItemUnit;
  weightLbs?: number | null;
  volumeCuft?: number | null;
}

/** Một dòng trên form (đơn vị hiển thị kg, m³). */
export interface LoadItemFormRow {
  description?: string;
  sku?: string;
  quantity?: number;
  unit?: LoadItemUnit;
  weightKg?: number | null;
  volumeM3?: number | null;
}

/** Một dòng hàng lúc tạo đơn: nhập số đo của MỘT kiện, app tự nhân với số kiện. */
export interface LoadGoodsRow {
  description?: string;
  quantity?: number;
  unit?: LoadItemUnit;
  kgEach?: number | null;
  m3Each?: number | null;
}
