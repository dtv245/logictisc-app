/** Những thông tin một đơn còn thiếu: câu hỏi của backend, cộng trọng lượng và thể tích còn trống. */
import type { AiGap } from "@/types/ai/ai.types";
import type { Load } from "@/types/loads/load.types";

/** Ô nhập được ngay trong ngăn xem nhanh. Tên trùng với form sửa đơn (km, kg, m³). */
export type LoadInfoField = "requestedPickupDate" | "requestedDeliveryDate" | "distanceKm" | "weightKg" | "volumeM3";

export interface MissingInfoCard {
  key: string;
  fields: LoadInfoField[];
  isBlocking: boolean;
  /** Bỏ trống khi màn tự thấy ô còn trống, backend không hỏi. */
  gap?: AiGap;
}

/** Luật nào sửa được bằng một ô nhập. Luật khác (địa chỉ, tọa độ, giá cước, hàng nguy hiểm) mở form sửa đơn. */
const RULE_FIELDS: Readonly<Record<string, LoadInfoField[]>> = {
  MISSING_PICKUP_SCHEDULE: ["requestedPickupDate"],
  MISSING_DELIVERY_SCHEDULE: ["requestedDeliveryDate"],
  INVALID_APPOINTMENT_WINDOW: ["requestedPickupDate", "requestedDeliveryDate"],
  MISSING_DISTANCE: ["distanceKm"],
};

/** Mục chặn xếp xe đứng trước. Hai luật cùng hỏi một ô thì chỉ mục đầu có ô nhập. */
export const missingInfoCards = (load: Load, gaps: readonly AiGap[]): MissingInfoCard[] => {
  const used = new Set<LoadInfoField>();
  const claim = (fields: LoadInfoField[] = []) => {
    const free = fields.filter((field) => !used.has(field));
    free.forEach((field) => used.add(field));
    return free;
  };
  const cards: MissingInfoCard[] = gaps.map((gap) => ({
    key: gap.id,
    fields: claim(RULE_FIELDS[gap.ruleCode]),
    gap,
    isBlocking: gap.severity === "BLOCKING",
  }));
  if (!load.weightLbs) cards.push({ key: "weightKg", fields: ["weightKg"], isBlocking: false });
  if (!load.volumeCuft) cards.push({ key: "volumeM3", fields: ["volumeM3"], isBlocking: false });
  return cards;
};
