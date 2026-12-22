/** Chuyển dòng hàng giữa form (kg, m³) và API (lbs, ft³), và so tổng với số đo của Load. */
import type { LoadItemFormRow, LoadItemRequest, LoadItemView } from "@/types/loads/loadItems.types";
import { cubicFeetToCubicMeters, cubicMetersToCubicFeet, kgToLbs, lbsToKg } from "@/utils/loads/loadUnits";

const positive = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

export function toLoadItemRequests(rows: readonly LoadItemFormRow[] | undefined): LoadItemRequest[] {
  return (rows ?? [])
    .filter((row) => row.description?.trim())
    .map((row) => ({
      description: row.description!.trim(),
      sku: row.sku?.trim() || null,
      quantity: row.quantity ?? 1,
      unit: row.unit ?? "OTHER",
      weightLbs: positive(row.weightKg) ? kgToLbs(row.weightKg) : null,
      volumeCuft: positive(row.volumeM3) ? cubicMetersToCubicFeet(row.volumeM3) : null,
    }));
}

export function toLoadItemFormRows(items: readonly LoadItemView[]): LoadItemFormRow[] {
  return items.map((item) => ({
    description: item.description,
    ...(item.sku ? { sku: item.sku } : {}),
    quantity: item.quantity,
    unit: item.unit,
    weightKg: positive(item.weightLbs) ? lbsToKg(item.weightLbs) : null,
    volumeM3: positive(item.volumeCuft) ? cubicFeetToCubicMeters(item.volumeCuft) : null,
  }));
}

export interface MeasureCheck {
  /** Tổng các dòng có số đo; null khi không dòng nào có. */
  total: number | null;
  /** Mọi dòng đều có số đo. */
  complete: boolean;
  /** Khớp quy tắc backend: đủ dòng → bằng tổng Load (± dung sai); thiếu dòng → không vượt. */
  matches: boolean;
}

/** Cùng quy tắc với LoadItemService.checkAgainstLoad, tính trên đơn vị hiển thị. */
export function checkMeasure(values: ReadonlyArray<number | null | undefined>, loadValue: number | null | undefined, tolerance: number): MeasureCheck {
  const known = values.filter(positive);
  const total = known.length ? known.reduce((sum, value) => sum + value, 0) : null;
  const complete = known.length > 0 && known.length === values.length;
  if (total === null || loadValue == null) return { total, complete, matches: true };
  const matches = complete ? Math.abs(total - loadValue) <= tolerance : total <= loadValue + tolerance;
  return { total, complete, matches };
}

/** Dung sai theo kg/m³ tương ứng 1 lbs và 0,1 ft³ của backend. */
export const WEIGHT_TOLERANCE_KG = 0.45;
export const VOLUME_TOLERANCE_M3 = 0.0028;
