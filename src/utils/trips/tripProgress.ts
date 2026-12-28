/** Bước hiện tại và việc kế tiếp của chuyến, suy từ trạng thái chuyến và mốc của từng điểm dừng. */
import { ALLOWED_NEXT_ACTIONS } from "@/api/trips/tripExecution.api";
import type { TripStopAction } from "@/hooks/trips/useTripStopActions";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { isStatus } from "@/utils/status/statusMatch";

export const TRIP_PHASES = ["planned", "dispatched", "pickup", "delivery", "completed"] as const;
export type TripPhase = (typeof TRIP_PHASES)[number];

export type StopKind = "pickup" | "delivery" | "other";

export const stopKind = (stop: Pick<TripStopExecution, "type">): StopKind => {
  const type = stop.type.toUpperCase();
  if (type.includes("PICKUP")) return "pickup";
  return type.includes("DELIVERY") ? "delivery" : "other";
};

/** Việc kế tiếp của một điểm dừng; điểm đã rời thì không còn. */
export const nextStopAction = (stop: Pick<TripStopExecution, "status">): TripStopAction | undefined =>
  ALLOWED_NEXT_ACTIONS[(stop.status || "PENDING").toUpperCase()]?.action;

/**
 * Backend không tự đổi trạng thái chuyến khi ghi mốc điểm dừng, nên chuyến "Chờ phát lệnh" vẫn có thể
 * đã đến điểm lấy. Khi đó bước hiện tại đi theo điểm dừng.
 */
export const tripPhase = (
  status: string | null | undefined,
  orderedStops: readonly TripStopExecution[],
): TripPhase => {
  if (isStatus(status, "completed")) return "completed";

  const hasStarted = orderedStops.some((stop) => !isStatus(stop.status || "PENDING", "pending"));
  if (!hasStarted && !isStatus(status, "in_progress")) {
    return isStatus(status, "active") ? "dispatched" : "planned";
  }
  const next = orderedStops.find((stop) => !isStatus(stop.status, "departed"));
  return next && stopKind(next) === "pickup" ? "pickup" : "delivery";
};
