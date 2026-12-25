/**
 * Chuyển danh sách điểm dừng của chuyến thành nguồn dữ liệu cho bản đồ.
 *
 * Chỉ dùng tọa độ thật do `GET /api/trips/{id}/stops` trả về. Không nội suy vị
 * trí, không lấy địa chỉ text rồi tự đoán tọa độ. Chuyến chỉ có một điểm dừng
 * có tọa độ thì không thể vẽ tuyến — trả `null` để màn hình nói rõ lý do.
 */

import type { TripStopExecution } from "@/types/trips/trips.types";
import type { DispatchLoadStopSource } from "@/utils/tms-flow/mapboxLoadStops";
import { isValidCoordinatePair } from "@/utils/tms-flow/mapbox";

export interface TripRoutePoint {
  latitude: number;
  longitude: number;
  label: string;
}

export interface TripRouteSource {
  /** Nguồn cho lớp pin A/B của `DispatchMapLayers`. */
  load: DispatchLoadStopSource;
  origin: TripRoutePoint;
  destination: TripRoutePoint;
  /** Tổng số điểm dừng backend trả về, kể cả điểm không có tọa độ. */
  stopCount: number;
  /**
   * Điểm đầu và điểm cuối trùng tọa độ (dữ liệu demo thường như vậy).
   * Không có đường đi để vẽ, và cũng không gọi OSRM.
   */
  samePoint: boolean;
}

const stopLabel = (stop: TripStopExecution): string =>
  stop.addressCity?.trim() || stop.type?.trim() || "Điểm dừng";

/**
 * `stops` phải được sắp theo `order` tăng dần. Điểm đi là điểm có tọa độ đầu
 * tiên, điểm đến là điểm có tọa độ cuối cùng — điểm dừng thiếu tọa độ không
 * được kéo tuyến lệch về một vị trí không tồn tại.
 */
export const buildTripRouteSource = (
  stops: readonly TripStopExecution[] | null | undefined,
): TripRouteSource | null => {
  const ordered = [...(stops ?? [])].sort((left, right) => left.order - right.order);
  const located = ordered.filter((stop) =>
    isValidCoordinatePair(stop.latitude, stop.longitude),
  );

  if (located.length < 2) return null;

  const first = located[0];
  const last = located[located.length - 1];
  const originLabel = stopLabel(first);
  const destinationLabel = stopLabel(last);
  const samePoint =
    first.latitude === last.latitude && first.longitude === last.longitude;

  return {
    load: {
      id: first.tripId,
      originCity: originLabel,
      destinationCity: destinationLabel,
      originAddress: originLabel,
      destinationAddress: destinationLabel,
      originLatitude: first.latitude as number,
      originLongitude: first.longitude as number,
      destinationLatitude: last.latitude as number,
      destinationLongitude: last.longitude as number,
    },
    origin: {
      latitude: first.latitude as number,
      longitude: first.longitude as number,
      label: originLabel,
    },
    destination: {
      latitude: last.latitude as number,
      longitude: last.longitude as number,
      label: destinationLabel,
    },
    stopCount: ordered.length,
    samePoint,
  };
};
