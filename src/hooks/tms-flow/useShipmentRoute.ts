/**
 * Tuyến đường ước tính giữa điểm lấy và điểm giao của một lô hàng.
 * Dùng cho bản đồ tuyến của hồ sơ Load (`/loads/show/:id`), cùng nguồn với màn điều phối:
 * Mapbox Directions khi có token public hợp lệ, ngược lại OSRM (useRouteEstimate).
 * Đây là tuyến ƯỚC TÍNH, không phải tuyến đã duyệt hay hành trình GPS thực tế.
 */
import { env } from "@/config/env";
import { useMapboxRoute } from "@/hooks/tms-flow/useMapboxRoute";
import { useRouteEstimate } from "@/hooks/routing/useRouteEstimate";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import { validateMapboxPublicToken } from "@/utils/tms-flow/mapbox";

type Coordinate = { latitude: number; longitude: number };

export interface ShipmentRoute {
  hasMapboxToken: boolean;
  routeCoordinates: [number, number][];
  distanceMeters: number | null;
  durationSeconds: number | null;
  isLoading: boolean;
  isError: boolean;
  isFallbackStraightLine: boolean;
}

/** Bản đồ chỉ cần hai tọa độ, nên đơn đang nhập chưa lưu cũng xem trước được tuyến. */
export type RouteEnds = Pick<TmsShipmentView, "originLatitude" | "originLongitude" | "destinationLatitude" | "destinationLongitude">;

const point = (latitude?: number | null, longitude?: number | null): Coordinate | null =>
  latitude != null && longitude != null ? { latitude, longitude } : null;

export function useShipmentRoute(shipment: RouteEnds | undefined | null, options: { enabled?: boolean } = {}): ShipmentRoute {
  const enabled = Boolean(shipment) && options.enabled !== false;
  const hasMapboxToken = validateMapboxPublicToken(env.mapboxAccessToken).valid;
  const origin = enabled ? point(shipment?.originLatitude, shipment?.originLongitude) : null;
  const destination = enabled ? point(shipment?.destinationLatitude, shipment?.destinationLongitude) : null;

  const mapboxRoute = useMapboxRoute(origin, destination, { enabled: enabled && hasMapboxToken });
  const osrmRoute = useRouteEstimate(
    hasMapboxToken ? null : origin,
    hasMapboxToken ? null : destination,
    { includeGeometry: true },
  );

  if (hasMapboxToken) {
    return {
      hasMapboxToken,
      routeCoordinates: mapboxRoute.routeCoordinates,
      distanceMeters: mapboxRoute.distanceMeters,
      durationSeconds: mapboxRoute.durationSeconds,
      isLoading: mapboxRoute.isLoading,
      isError: mapboxRoute.isError,
      isFallbackStraightLine: mapboxRoute.isFallbackStraightLine,
    };
  }
  return {
    hasMapboxToken,
    routeCoordinates: osrmRoute.estimate?.coordinates ?? [],
    distanceMeters: osrmRoute.estimate ? Math.round(osrmRoute.estimate.distanceMiles * 1609.344) : null,
    durationSeconds: osrmRoute.estimate ? Math.round(osrmRoute.estimate.durationMinutes * 60) : null,
    isLoading: osrmRoute.isLoading,
    isError: osrmRoute.isError,
    isFallbackStraightLine: false,
  };
}
