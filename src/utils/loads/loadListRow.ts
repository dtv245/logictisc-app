/** Suy ra nhãn cảnh báo và bước tiếp theo của một đơn trong bảng, chỉ từ dữ liệu backend trả về. */
import { TMS_RISK_WINDOW_HOURS } from "@/constants/tms";
import type { Load } from "@/types/loads/load.types";
import { isLoadFinalStatus } from "@/utils/loads/loadMutability";
import { isStatus } from "@/utils/status/statusMatch";
import { getTmsOverdue } from "@/utils/tms-flow/overdue";

const MINUTE = 60_000;

export type LoadAlert =
  | { kind: "pickupLate" | "deliveryLate" | "pickupSoon"; minutes: number }
  | { kind: "missingInfo" };

export type LoadNextStep = "complete" | "dispatch" | "track" | "invoice";

/** Đơn đã có xe hoặc đã qua bước xếp xe. */
const ON_THE_WAY = ["ASSIGNED", "DISPATCHED", "PICKED_UP", "IN_TRANSIT"] as const;

const isCancelled = (load: Load): boolean => Boolean(load.cancelledAt) || isStatus(load.status, "CANCELLED");
const isFinished = (load: Load): boolean => Boolean(load.deliveredAt) || isLoadFinalStatus(load.status);
const hasTruck = (load: Load): boolean =>
  Boolean(load.assignedTruckId) || ON_THE_WAY.some((status) => isStatus(load.status, status));

/** Mỗi đơn chỉ hiện một cảnh báo: đã trễ, rồi thiếu thông tin, rồi sắp tới giờ lấy mà chưa có xe. */
export const loadAlert = (load: Load, hasBlockingGaps: boolean, now: number): LoadAlert | null => {
  if (isCancelled(load) || isFinished(load)) return null;

  const [latest] = getTmsOverdue(load, now).reasons;
  if (latest) {
    return {
      kind: latest.kind === "pickup" ? "pickupLate" : "deliveryLate",
      minutes: Math.floor(latest.overdueMilliseconds / MINUTE),
    };
  }
  if (hasTruck(load)) return null;
  if (hasBlockingGaps) return { kind: "missingInfo" };

  const minutesLeft = load.requestedPickupDate
    ? Math.floor((Date.parse(load.requestedPickupDate) - now) / MINUTE)
    : Number.NaN;
  return minutesLeft <= TMS_RISK_WINDOW_HOURS * 60 ? { kind: "pickupSoon", minutes: minutesLeft } : null;
};

/** Mỗi đơn chỉ có một bước tiếp theo; đơn đã hủy thì không còn bước nào. */
export const loadNextStep = (load: Load, hasBlockingGaps: boolean): LoadNextStep | null => {
  if (isCancelled(load)) return null;
  if (isFinished(load)) return "invoice";
  if (hasTruck(load)) return "track";
  return hasBlockingGaps ? "complete" : "dispatch";
};

/** Khoá chữ và số để ghi một khoảng thời gian ngắn gọn: từ một ngày trở lên thì chỉ ghi ngày. */
export const shortDuration = (
  totalMinutes: number,
): { key: "days" | "hoursMinutes" | "hours" | "minutes"; values: Record<string, number> } => {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 24) return { key: "days", values: { days: Math.floor(hours / 24) } };
  if (hours === 0) return { key: "minutes", values: { minutes } };
  return minutes === 0 ? { key: "hours", values: { hours } } : { key: "hoursMinutes", values: { hours, minutes } };
};

/** Tên địa điểm ngắn gọn để đọc: bỏ phần trống và phần lặp lại (Cần Thơ, Cần Thơ). */
export const placeName = (...parts: (string | null | undefined)[]): string =>
  [...new Set(parts.map((part) => part?.trim()).filter(Boolean))].join(", ");
