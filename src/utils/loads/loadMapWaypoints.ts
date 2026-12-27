/**
 * Điểm dừng của chuyến → chấm đánh số trên bản đồ Load.
 * Bỏ các điểm của chính Load đang xem (đã có ghim A/B) và điểm thiếu/sai tọa độ; không suy đoán tọa độ.
 */
import type { TripStopExecution } from "@/types/trips/trips.types";
import type { DispatchMapWaypoint } from "@/types/tms-flow/mapbox.types";
import { isValidCoordinatePair } from "@/utils/tms-flow/mapbox";

const DONE_STATUSES = new Set(["SERVICE_COMPLETED", "DEPARTED"]);

export function tripStopsToWaypoints(
  stops: TripStopExecution[],
  /** Đơn đang xem; `null` là lấy mọi điểm được đưa vào. */
  currentLoadId: string | null,
  labels: { pickup: string; delivery: string },
): DispatchMapWaypoint[] {
  return [...stops]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((stop, index) => ({ stop, sequence: stop.order ?? index + 1 }))
    .filter(({ stop }) => currentLoadId === null || String(stop.loadId ?? "") !== currentLoadId)
    .filter(({ stop }) => isValidCoordinatePair(stop.latitude ?? null, stop.longitude ?? null))
    .map(({ stop, sequence }) => {
      const kind: DispatchMapWaypoint["kind"] = String(stop.type).toUpperCase() === "PICKUP" ? "pickup" : "delivery";
      return {
        id: String(stop.id ?? `${sequence}`),
        sequence,
        kind,
        label: kind === "pickup" ? labels.pickup : labels.delivery,
        address: [stop.addressLine1, stop.addressCity, stop.addressState].filter(Boolean).join(", ") || "—",
        lat: stop.latitude as number,
        lng: stop.longitude as number,
        done: DONE_STATUSES.has(String(stop.status ?? "").toUpperCase()),
      };
    });
}
