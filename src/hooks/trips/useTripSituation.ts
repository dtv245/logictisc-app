/** Điểm dừng, giờ dự kiến và tài xế đang chạy của một chuyến, gom cho ngăn xem nhanh. */
import { useCustom } from "@refinedev/core";
import { useMemo } from "react";

import { TRIP_EXECUTION_ENDPOINTS } from "@/api/trips/tripExecution.api";
import { useTripMainDriver } from "@/hooks/trips/useTripMainDriver";
import { useTripEta } from "@/hooks/trips/useTripPlanning";
import { useTripStops } from "@/hooks/trips/useTripStops";
import type { ApiError } from "@/types/api.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TripDriverAssignment } from "@/types/trips/trips.types";
import { isClosedTripStatus } from "@/utils/trips/tripDisplay";
import { describeTripSituation } from "@/utils/trips/tripSituation";

const NO_DRIVERS: TripDriverAssignment[] = [];

export function useTripSituation(trip: Trip | undefined) {
  const tripId = trip ? String(trip.id) : undefined;
  const stopsQuery = useTripStops(tripId);
  const { stops } = stopsQuery;
  // Chuyến đã đóng thì không còn giờ dự kiến.
  const etaQuery = useTripEta(tripId, {
    enabled: stops.length > 0 && !isClosedTripStatus(trip?.status),
  });
  const driversQuery = useCustom<TripDriverAssignment[], ApiError>({
    url: TRIP_EXECUTION_ENDPOINTS.drivers(tripId ?? ""),
    method: "get",
    queryOptions: { enabled: Boolean(tripId) },
    errorNotification: false,
  });

  const progress = useMemo(
    () => describeTripSituation(stops, etaQuery.data?.stops),
    [etaQuery.data?.stops, stops],
  );
  const assignments = driversQuery.data?.data;
  const driver = useTripMainDriver(Array.isArray(assignments) ? assignments : NO_DRIVERS);

  return {
    ...progress,
    driver,
    driversQuery: { isError: driversQuery.isError, isLoading: Boolean(tripId) && driversQuery.isLoading },
    etaLimitations: etaQuery.data?.limitations ?? [],
    etaQuery: { isError: etaQuery.isError, isLoading: etaQuery.isLoading },
    stops,
    stopsQuery: { isError: stopsQuery.isError, isLoading: stopsQuery.isLoading },
  };
}

export type TripSituationState = ReturnType<typeof useTripSituation>;
