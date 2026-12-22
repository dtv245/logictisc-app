/**
 * Tuyến đường của một chuyến: điểm dừng (GET /api/trips/{id}/stops) → điểm đi/đến có tọa độ
 * → OSRM (`useRouteEstimate`). Không có geometry thì nối thẳng A–B và đánh dấu là đường tham khảo.
 * Tách từ bảng chuyến xe cũ (`pages/trips/list.tsx`), logic giữ nguyên.
 */
import { useCustom } from "@refinedev/core";
import { useMemo } from "react";

import { TRIP_EXECUTION_ENDPOINTS } from "@/api/trips/tripExecution.api";
import { useRouteEstimate } from "@/hooks/useRouteEstimate";
import type { ApiError } from "@/types/api.types";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { buildTripRouteSource } from "@/utils/trips/tripRoute";

export function useTripRoute(tripId: string | undefined) {
  const {
    data: stopsResponse,
    isLoading: stopsLoading,
    isError: stopsError,
  } = useCustom<TripStopExecution[], ApiError>({
    url: TRIP_EXECUTION_ENDPOINTS.stops(tripId ?? ""),
    method: "get",
    config: { query: { page: 1, pageSize: 100 } },
    queryOptions: { enabled: Boolean(tripId) },
    errorNotification: false,
  });

  const stops = useMemo(
    () => (Array.isArray(stopsResponse?.data) ? stopsResponse.data : []),
    [stopsResponse],
  );
  const routeSource = useMemo(() => buildTripRouteSource(stops), [stops]);

  // Cùng nguồn tuyến với màn chi tiết đơn hàng (OSRM), không cần Mapbox token.
  const estimate = useRouteEstimate(
    routeSource?.origin ?? null,
    routeSource?.destination ?? null,
    { includeGeometry: true },
  );
  const routeCoordinates = estimate.estimate?.coordinates;
  const hasGeometry = Boolean(
    routeCoordinates && routeCoordinates.length >= 2,
  );

  // A/B pins + the OSRM line, or a dashed straight reference line when geometry is unavailable.
  const mapCoordinates: MapboxLngLat[] = useMemo(() => {
    if (!routeSource || routeSource.samePoint) return [];
    if (hasGeometry) return [...(routeCoordinates as MapboxLngLat[])];
    return [
      [routeSource.origin.longitude, routeSource.origin.latitude],
      [routeSource.destination.longitude, routeSource.destination.latitude],
    ];
  }, [hasGeometry, routeCoordinates, routeSource]);

  const distanceMeters =
    estimate.estimate?.distanceMiles != null
      ? estimate.estimate.distanceMiles * 1609.344
      : null;
  const durationSeconds =
    estimate.estimate?.durationMinutes != null
      ? estimate.estimate.durationMinutes * 60
      : null;
  const isReferenceLine =
    Boolean(routeSource) && !routeSource?.samePoint && !hasGeometry;

  return {
    routeSource,
    stopsLoading: Boolean(tripId) && stopsLoading,
    stopsError,
    mapCoordinates,
    distanceMeters,
    durationSeconds,
    isRouteLoading: estimate.isLoading,
    isRouteError: estimate.isError,
    isReferenceLine,
  };
}
