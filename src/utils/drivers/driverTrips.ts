/** Chuyến của xe tài xế đang giữ, gom theo tháng. */
import type { Trip } from "@/types/trips/trip.types";
import { convertDistance } from "@/utils/formatters/distance";
import { isStatus } from "@/utils/status/statusMatch";
import { plannedTripMiles } from "@/utils/trips/tripDisplay";

const ranAt = ({ completedAt, dispatchedAt }: Trip): string | null => dispatchedAt ?? completedAt ?? null;

/** Các chuyến đã phát lệnh, chuyến mới nhất trước. */
export const recentTrips = (trips: readonly Trip[]): Trip[] =>
  trips
    .filter((trip) => ranAt(trip) !== null && !isStatus(trip.status, "cancelled"))
    .sort((left, right) => (ranAt(right) ?? "").localeCompare(ranAt(left) ?? ""));

const isSameMonth = (value: string, month: Date): boolean => {
  const date = new Date(value);
  return date.getMonth() === month.getMonth() && date.getFullYear() === month.getFullYear();
};

const milesOf = (trip: Trip): number => Number(trip.actualDistanceMiles ?? plannedTripMiles(trip) ?? 0);
const toKm = (miles: number): number => convertDistance(miles, "mi", "km");

/** Từ lúc phát lệnh tới lúc xong, tính cả thời gian chờ ở điểm dừng. */
export const tripMinutes = ({ completedAt, dispatchedAt }: Trip): number | null => {
  if (!completedAt || !dispatchedAt) return null;
  const minutes = (Date.parse(completedAt) - Date.parse(dispatchedAt)) / 60_000;
  return Number.isFinite(minutes) && minutes >= 0 ? minutes : null;
};

export const tripsOfMonth = (trips: readonly Trip[], month: Date) => {
  const items = recentTrips(trips).filter((trip) => isSameMonth(ranAt(trip) ?? "", month));
  return {
    emptyKm: toKm(items.reduce((sum, { emptyMiles }) => sum + Number(emptyMiles ?? 0), 0)),
    items,
    km: toKm(items.reduce((sum, trip) => sum + milesOf(trip), 0)),
  };
};
