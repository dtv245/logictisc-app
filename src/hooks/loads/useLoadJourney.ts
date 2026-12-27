/**
 * Chuyến chở một đơn: tìm chuyến, xác minh chuyến có điểm dừng của đơn, tài xế, giờ dự kiến,
 * và lệnh gắn hoặc gỡ đơn. Chưa xác minh thì không hiện xe, tài xế hay giờ của chuyến đó.
 */
import { useCan } from "@refinedev/core";
import { useCallback } from "react";

import { useLoadEta } from "@/hooks/loads/useLoadTracking";
import { useTripCandidatesForLoad } from "@/hooks/tms-flow/useTripsForLoad";
import { useTripDriverAssignments } from "@/hooks/trips/useTripDriverAssignments";
import { useTripMainDriver } from "@/hooks/trips/useTripMainDriver";
import { useTripPlanningActions } from "@/hooks/trips/useTripPlanning";
import { useTripStops } from "@/hooks/trips/useTripStops";
import type { Load } from "@/types/loads/load.types";
import { isLoadFinalStatus } from "@/utils/loads/loadMutability";
import { selectTripForLoad } from "@/utils/tms-flow/tripForLoad";
import { isLockedStop } from "@/utils/trips/stopReorder";
import { isClosedTripStatus } from "@/utils/trips/tripDisplay";

export function useLoadJourney(load: Load) {
  const loadId = String(load.id);
  const tripsAccess = useCan({ resource: "trips", action: "list" });
  const canReadTrips = tripsAccess.data?.can === true;
  const canManageTrips = useCan({ resource: "trips", action: "edit" }).data?.can === true;
  const candidates = useTripCandidatesForLoad(loadId, { enabled: canReadTrips });
  const selected = selectTripForLoad(candidates.trips);

  const stopsQuery = useTripStops(selected?.id);
  const ownStops = stopsQuery.stops.filter((stop) => stop.loadId === loadId);
  const trip = ownStops.length > 0 ? selected : null;
  const { drivers } = useTripDriverAssignments(trip?.id ?? "");
  const driver = useTripMainDriver(drivers);
  const eta = useLoadEta(loadId, { enabled: Boolean(trip) && !isLoadFinalStatus(load.status) });
  const planning = useTripPlanningActions();

  const { refetch: refetchTrips } = candidates;
  const { refetch: refetchStops } = stopsQuery;
  const { refetch: refetchEta } = eta;
  const refresh = useCallback(() => {
    refetchTrips();
    void refetchStops();
    refetchEta();
  }, [refetchEta, refetchStops, refetchTrips]);

  const canChange = canManageTrips && !isLoadFinalStatus(load.status) && !load.cancelledAt;

  return {
    /** Đơn chưa có chuyến và còn gắn được. */
    canAttach: canChange && canReadTrips && !candidates.isLoading && !candidates.isError && !selected,
    canDetach: canChange && trip !== null && !isClosedTripStatus(trip.status),
    /** Điểm dừng của đơn đã bắt đầu thì backend không cho gỡ. */
    isDetachLocked: ownStops.some(isLockedStop),
    detach: async () => {
      if (!trip) return;
      try {
        await planning.detachLoad(trip.id, loadId, trip.version ?? 0);
      } finally {
        refresh();
      }
    },
    driver,
    eta,
    isChanging: planning.isSubmitting,
    isForbidden: !tripsAccess.isLoading && !canReadTrips,
    isLoading: tripsAccess.isLoading || candidates.isLoading || stopsQuery.isLoading,
    isTripsError: candidates.isError || stopsQuery.isError,
    refresh,
    trip,
    /** Mọi chuyến backend trả về cho đơn này, chuyến đang chọn đứng trước. */
    trips: selected ? [selected, ...candidates.trips.filter(({ id }) => id !== selected.id)] : [],
  };
}

export type LoadJourney = ReturnType<typeof useLoadJourney>;
