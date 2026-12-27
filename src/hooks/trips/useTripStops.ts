/** Điểm dừng của một chuyến (GET /api/trips/{id}/stops), xếp theo thứ tự chạy. */
import { useCustom } from "@refinedev/core";
import { useMemo } from "react";

import { TRIP_EXECUTION_ENDPOINTS } from "@/api/trips/tripExecution.api";
import type { ApiError } from "@/types/api.types";
import type { TripStopExecution } from "@/types/trips/trips.types";

export function useTripStops(tripId: string | undefined) {
  const query = useCustom<TripStopExecution[], ApiError>({
    url: TRIP_EXECUTION_ENDPOINTS.stops(tripId ?? ""),
    method: "get",
    config: { query: { page: 1, pageSize: 100 } },
    queryOptions: { enabled: Boolean(tripId) },
    errorNotification: false,
  });
  const data = query.data?.data;
  const stops = useMemo(
    () => (Array.isArray(data) ? [...data].sort((left, right) => left.order - right.order) : []),
    [data],
  );

  return {
    error: query.error ?? null,
    isError: query.isError,
    isLoading: Boolean(tripId) && query.isLoading,
    refetch: () => query.refetch(),
    stops,
  };
}
