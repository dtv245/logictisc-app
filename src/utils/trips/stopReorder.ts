/**
 * Đổi thứ tự điểm dừng phía client, cùng quy tắc với TripStopPlanningService.reorder:
 * điểm đã bắt đầu (khác PENDING) giữ nguyên vị trí; điểm lấy của một Load phải trước điểm giao của chính Load đó.
 */
import type { TripStopExecution } from "@/types/trips/trips.types";

export const isLockedStop = (stop: TripStopExecution) => String(stop.status ?? "PENDING").toUpperCase() !== "PENDING";

/** Đổi chỗ với điểm kề bên (bỏ qua nếu một trong hai bị khóa); trả mảng mới hoặc null nếu không đổi được. */
export function moveStop(stops: readonly TripStopExecution[], index: number, direction: -1 | 1): TripStopExecution[] | null {
  const target = index + direction;
  if (target < 0 || target >= stops.length) return null;
  if (isLockedStop(stops[index]) || isLockedStop(stops[target])) return null;
  const next = [...stops];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Load có điểm giao đứng trước điểm lấy (vi phạm PICKUP_AFTER_DELIVERY). */
export function pickupAfterDeliveryLoads(stops: readonly TripStopExecution[]): string[] {
  const firstDelivery = new Map<string, number>();
  const bad = new Set<string>();
  stops.forEach((stop, index) => {
    if (!stop.loadId) return;
    const type = String(stop.type).toUpperCase();
    if (type === "DELIVERY" && !firstDelivery.has(stop.loadId)) firstDelivery.set(stop.loadId, index);
    if (type === "PICKUP" && firstDelivery.has(stop.loadId)) bad.add(stop.loadId);
  });
  return [...bad];
}

export const sameOrder = (a: readonly TripStopExecution[], b: readonly TripStopExecution[]) =>
  a.length === b.length && a.every((stop, index) => stop.id === b[index].id);
