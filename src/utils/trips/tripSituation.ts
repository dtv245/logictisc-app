/** Chuyến đang ở đâu trong lộ trình: đã xong mấy điểm, điểm kế tiếp và giờ đến của điểm đó. */
import type { StopEta } from "@/types/trips/tripPlanning.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { isStatus } from "@/utils/status/statusMatch";

export interface TripSituation {
  doneCount: number;
  /** Số phút trễ so với giờ hẹn của điểm kế tiếp; `null` khi đúng giờ hoặc chưa tính được. */
  lateMinutes: number | null;
  nextEta?: StopEta;
  nextStop?: TripStopExecution;
}

export const describeTripSituation = (
  orderedStops: readonly TripStopExecution[],
  etas: readonly StopEta[] = [],
): TripSituation => {
  const nextStop = orderedStops.find((stop) => !isStatus(stop.status, "departed"));
  const nextEta = nextStop && etas.find((eta) => eta.stopId === nextStop.id);
  const late = nextEta?.lateMinutes ?? 0;

  return {
    doneCount: orderedStops.filter((stop) => isStatus(stop.status, "departed")).length,
    lateMinutes: late > 0 ? late : null,
    nextEta,
    nextStop,
  };
};
