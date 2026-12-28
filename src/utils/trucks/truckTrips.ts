/** Tóm tắt các chuyến của một xe. */
import type { Trip } from "@/types/trips/trip.types";
import { convertDistance } from "@/utils/formatters/distance";
import { isStatus } from "@/utils/status/statusMatch";
import { plannedTripMiles } from "@/utils/trips/tripDisplay";

export interface TruckTripSummary {
  current?: Trip;
  /** Các chuyến đã chạy trong tháng, tính theo ngày phát lệnh. */
  month: { count: number; km: number };
}

export const summarizeTruckTrips = (trips: readonly Trip[], now: Date): TruckTripSummary => {
  const ranThisMonth = trips.filter(({ completedAt, dispatchedAt, status }) => {
    const ranAt = dispatchedAt ?? completedAt;
    if (!ranAt || isStatus(status, "cancelled")) return false;
    const date = new Date(ranAt);
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  });
  const miles = ranThisMonth.reduce(
    (sum, trip) => sum + Number(trip.actualDistanceMiles ?? plannedTripMiles(trip) ?? 0),
    0,
  );

  return {
    current:
      trips.find(({ status }) => isStatus(status, "in_progress")) ?? trips.find(({ status }) => isStatus(status, "active")),
    month: { count: ranThisMonth.length, km: convertDistance(miles, "mi", "km") },
  };
};
