/** Mọi dữ liệu của trang chi tiết chuyến: điểm dừng, giờ dự kiến, đơn hàng, xe và tài xế. */
import { useCan, useMany, useOne } from "@refinedev/core";
import { useCallback, useMemo } from "react";

import { useTripDriverAssignments } from "@/hooks/trips/useTripDriverAssignments";
import { useTripMainDriver } from "@/hooks/trips/useTripMainDriver";
import { useTripEta } from "@/hooks/trips/useTripPlanning";
import { useTripStopActions, type TripStopAction } from "@/hooks/trips/useTripStopActions";
import type { ApiError } from "@/types/api.types";
import type { Load } from "@/types/loads/load.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { isClosedTripStatus } from "@/utils/trips/tripDisplay";

const useCanShow = (resource: string) =>
  useCan({ action: "show", resource }).data?.can === true;

export function useTripDetail(trip: Trip | undefined) {
  const tripId = trip ? String(trip.id) : "";
  const canShowLoads = useCanShow("loads");
  const canShowTruck = useCanShow("trucks");

  const stopActions = useTripStopActions(tripId);
  const { executeTransition, stops } = stopActions;
  const eta = useTripEta(tripId, {
    enabled: stops.length > 0 && !isClosedTripStatus(trip?.status),
  });
  const { refetch: refetchEta } = eta;

  // Đến hay rời một điểm làm giờ dự kiến của các điểm sau thay đổi.
  const recordStop = useCallback(
    async (action: TripStopAction, stopId: string) => {
      const saved = await executeTransition(action, stopId);
      if (saved) refetchEta();
      return saved;
    },
    [executeTransition, refetchEta],
  );

  const loadIds = useMemo(
    () => [...new Set(stops.flatMap((stop) => (stop.loadId ? [stop.loadId] : [])))],
    [stops],
  );
  const loadsQuery = useMany<Load, ApiError>({
    errorNotification: false,
    ids: loadIds,
    queryOptions: { enabled: canShowLoads && loadIds.length > 0, retry: false },
    resource: "loads",
  });
  const truckQuery = useOne<TruckResponse, ApiError>({
    errorNotification: false,
    id: trip?.truckId ?? "",
    queryOptions: { enabled: canShowTruck && Boolean(trip?.truckId), retry: false },
    resource: "trucks",
  });

  const assignments = useTripDriverAssignments(tripId);
  const mainDriver = useTripMainDriver(assignments.drivers);

  return {
    canExecute: stopActions.canExecute,
    drivers: {
      ...mainDriver,
      isError: assignments.isError,
      isLoading: assignments.isLoading,
    },
    etas: eta.data?.stops ?? [],
    isRecording: stopActions.isSubmitting,
    loads: loadsQuery.data?.data ?? [],
    loadsError: loadsQuery.isError,
    loadsLoading: loadIds.length > 0 && canShowLoads && loadsQuery.isLoading,
    loadCount: loadIds.length,
    recordStop,
    stops,
    stopsLoading: stopActions.isLoading,
    stopsError: stopActions.isError,
    truck: truckQuery.data?.data,
  };
}

export type TripDetailState = ReturnType<typeof useTripDetail>;
