/** Cả đội xe kèm chuyến đang chạy, tự tải lại theo chu kỳ của danh sách xe. */
import { useCan } from "@refinedev/core";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { fetchTripPlans } from "@/api/trips/tripTracking.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import { useTmsTrucks } from "@/hooks/tms-flow/useTmsQueries";
import { useTripsByStatus } from "@/hooks/tms-flow/useTripsByStatus";
import type { TripPlan } from "@/types/tms-flow/fleet.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { buildFleet } from "@/utils/tms-flow/fleet";

const REFRESH_MS = 60_000;
/** Mỗi chuyến cần hai lần gọi, nên chỉ theo dõi giờ dự kiến của chừng này chuyến. */
const MAX_TRACKED_TRIPS = 30;

const NO_TRUCKS: TruckResponse[] = [];
const NO_TRIPS: Trip[] = [];
const NO_PLANS: Record<string, TripPlan> = {};

export const useFleet = ({ enabled = true }: { enabled?: boolean } = {}) => {
  const { tenant } = useCurrentTenant();
  const canListTrips = useCan({ action: "list", resource: "trips" }).data?.can === true && enabled;
  const trucksQuery = useTmsTrucks({ enabled });
  const running = useTripsByStatus("IN_PROGRESS", canListTrips);
  const dispatched = useTripsByStatus("ACTIVE", canListTrips);

  const runningTrips = running.data?.data ?? NO_TRIPS;
  const dispatchedTrips = dispatched.data?.data ?? NO_TRIPS;
  const trips = useMemo(
    () => [...runningTrips, ...dispatchedTrips].filter((trip) => trip.truckId),
    [dispatchedTrips, runningTrips],
  );
  const trackedIds = useMemo(() => trips.slice(0, MAX_TRACKED_TRIPS).map((trip) => String(trip.id)), [trips]);

  const plansQuery = useQuery({
    enabled: trackedIds.length > 0,
    keepPreviousData: true,
    queryFn: ({ signal }) => fetchTripPlans(trackedIds, { signal }),
    queryKey: ["tms", tenant?.tenantKey ?? "tenant", "trip-plans", trackedIds],
    refetchInterval: REFRESH_MS,
    retry: false,
  });

  const trucks = trucksQuery.data?.items ?? NO_TRUCKS;
  const plans = plansQuery.data ?? NO_PLANS;
  const vehicles = useMemo(() => buildFleet(trucks, trips, plans), [plans, trips, trucks]);

  return {
    isError: trucksQuery.isError && !trucksQuery.data,
    isLoading: trucksQuery.isLoading,
    isTripsLoading: canListTrips && (running.isLoading || dispatched.isLoading),
    /** Lúc tải danh sách xe; backend chưa trả giờ ghi nhận vị trí. */
    loadedAt: trucksQuery.dataUpdatedAt,
    plans,
    /** Tải lại xe, chuyến và điểm dừng; xong thì mọi số liệu đã mới. */
    refetch: async () => {
      await Promise.all([trucksQuery.refetch(), running.refetch(), dispatched.refetch()]);
      if (trackedIds.length > 0) await plansQuery.refetch();
    },
    /** Mọi chuyến đang mở đã có xe, kể cả chuyến thứ hai của cùng một xe. */
    trips,
    tripsError: running.isError || dispatched.isError,
    vehicles,
  };
};
