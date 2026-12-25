/**
 * Adapter đơn vị cho Load: giao diện dùng km / kg / m³, backend vẫn lưu
 * `distance` (dặm), `weightLbs` (lbs), `volumeCuft` (ft³). Không đổi tên field API.
 *
 * Quy ước field trên form (chỉ tồn tại phía frontend):
 *   distanceKm  ↔ distance
 *   weightKg    ↔ weightLbs
 *   volumeM3    ↔ volumeCuft
 */

export const KM_PER_MILE = 1.609344;
export const KG_PER_LB = 0.45359237;
export const CUBIC_METERS_PER_CUBIC_FOOT = 0.028316846592;

const round = (value: number, digits: number): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

const toFinitePositive = (value: unknown): number | undefined => {
  if (value === null || value === undefined || value === "") return undefined;
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : undefined;
};

// Backend lưu dặm 1 số lẻ (form cũ precision 1); giữ 3 số lẻ để km → dặm → km không trôi.
export const kmToMiles = (km: number): number => round(km / KM_PER_MILE, 3);
export const milesToKm = (miles: number): number => round(miles * KM_PER_MILE, 1);
export const kgToLbs = (kg: number): number => round(kg / KG_PER_LB, 2);
export const lbsToKg = (lbs: number): number => round(lbs * KG_PER_LB, 2);
export const cubicMetersToCubicFeet = (m3: number): number => round(m3 / CUBIC_METERS_PER_CUBIC_FOOT, 2);
export const cubicFeetToCubicMeters = (ft3: number): number => round(ft3 * CUBIC_METERS_PER_CUBIC_FOOT, 3);

const MEASURES = [
  ["distanceKm", "distance", kmToMiles],
  ["weightKg", "weightLbs", kgToLbs],
  ["volumeM3", "volumeCuft", cubicMetersToCubicFeet],
] as const;

/**
 * Giá trị form (km/kg/m³) → payload backend (dặm/lbs/ft³). Bỏ field chỉ dùng ở form.
 *
 * Khi sửa, truyền `record` đang mở: ô không đổi gửi lại đúng số đã lưu (số hiển thị đã làm tròn),
 * ô bị xóa trống gửi `null` để backend xóa thay vì giữ số cũ.
 */
export function toLoadApiUnits(
  values: Record<string, unknown>,
  record?: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = { ...values };
  for (const [formField, apiField, toApi] of MEASURES) {
    delete result[formField];
    if (!(formField in values)) continue;
    const value = toFinitePositive(values[formField]);
    const isUnchanged = value !== undefined && value === fromLoadApiUnits(record)?.[formField];
    if (isUnchanged) result[apiField] = record?.[apiField];
    else if (value !== undefined) result[apiField] = toApi(value);
    else if (record) result[apiField] = null;
    else delete result[apiField];
  }
  return result;
}

/** Bản ghi backend (dặm/lbs/ft³) → giá trị form (km/kg/m³). Giữ nguyên field gốc. */
export function fromLoadApiUnits(record: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
  if (!record) return record;
  const result: Record<string, unknown> = { ...record };
  const miles = toFinitePositive(record.distance);
  if (miles !== undefined) result.distanceKm = milesToKm(miles);
  const lbs = toFinitePositive(record.weightLbs);
  if (lbs !== undefined) result.weightKg = lbsToKg(lbs);
  const ft3 = toFinitePositive(record.volumeCuft);
  if (ft3 !== undefined) result.volumeM3 = cubicFeetToCubicMeters(ft3);
  return result;
}
