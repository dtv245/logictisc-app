/**
 * Tên, ngày chạy và số km của từng chuyến trong quyết toán. Dòng quyết toán chỉ có mã chuyến nên phải
 * đọc riêng từng chuyến; vai không được xem chuyến thì lấy tên từ đơn hàng, không có số km kế hoạch.
 */
import { useCan, useDataProvider } from "@refinedev/core";
import { useQueries } from "@tanstack/react-query";

import { TRIP_EXECUTION_ENDPOINTS } from "@/api/trips/tripExecution.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { Load } from "@/types/loads/load.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TripDriverAssignment } from "@/types/trips/trips.types";
import { kmGap, type KmGap, type SettlementTripRow } from "@/utils/settlements/settlementRows";

export interface SettlementTrip extends SettlementTripRow {
  actualMiles?: number | null;
  /** Chỉ có khi lệch kế hoạch từ mức phải kiểm tra trở lên. */
  gap: KmGap | null;
  isError: boolean;
  isLoading: boolean;
  load?: Load;
  plannedMiles?: number | null;
  trip?: Trip;
}

export interface SettlementTripsResult {
  canSeeTrips: boolean;
  isError: boolean;
  isLoading: boolean;
  /** Đọc lại những chuyến bị lỗi. */
  retry: () => void;
  trips: SettlementTrip[];
}

interface TripRecords {
  assignments?: TripDriverAssignment[];
  load?: Load;
  trip?: Trip;
}

const useCanShow = (resource: string) => useCan({ action: "show", resource });

export const useSettlementTrips = (rows: readonly SettlementTripRow[], driverId: string): SettlementTripsResult => {
  const { tenant } = useCurrentTenant();
  const dataProvider = useDataProvider();
  const tripAccess = useCanShow("trips");
  const loadAccess = useCanShow("loads");
  const canSeeTrips = tripAccess.data?.can === true;
  const canSeeLoads = loadAccess.data?.can === true;
  const isChecking = tripAccess.isLoading || loadAccess.isLoading;

  const readTrip = async (tripId: string): Promise<TripRecords> => {
    const [trip, assignments] = await Promise.all([
      dataProvider().getOne<Trip>({ id: tripId, resource: "trips" }),
      dataProvider().custom!<TripDriverAssignment[]>({ method: "get", url: TRIP_EXECUTION_ENDPOINTS.drivers(tripId) }),
    ]);
    return { assignments: Array.isArray(assignments.data) ? assignments.data : [], trip: trip.data };
  };
  const readLoad = async (loadId: string): Promise<TripRecords> => ({
    load: (await dataProvider().getOne<Load>({ id: loadId, resource: "loads" })).data,
  });

  const records = useQueries({
    queries: rows.map(({ loadIds: [loadId], tripId }) => ({
      enabled: !isChecking && (canSeeTrips || (canSeeLoads && Boolean(loadId))),
      queryFn: () => (canSeeTrips ? readTrip(tripId) : readLoad(loadId)),
      queryKey: ["settlement-trip", tenant?.tenantKey, canSeeTrips ? "trip" : "load", tripId, loadId],
      retry: false,
    })),
  });

  const trips = rows.map((row, index): SettlementTrip => {
    const { data, isError, isInitialLoading } = records[index];
    const assignment = data?.assignments?.find(({ id }) => id === row.assignmentId)
      ?? data?.assignments?.find((candidate) => candidate.driverId === driverId);
    return {
      ...row,
      actualMiles: assignment?.actualMiles,
      gap: row.paidMiles === null ? null : kmGap(assignment?.plannedMiles, assignment?.actualMiles),
      isError,
      isLoading: isChecking || isInitialLoading,
      load: data?.load,
      plannedMiles: assignment?.plannedMiles,
      trip: data?.trip,
    };
  });

  return {
    canSeeTrips,
    isError: trips.some(({ isError }) => isError),
    isLoading: trips.some(({ isLoading }) => isLoading),
    retry: () => records.filter(({ isError }) => isError).forEach(({ refetch }) => void refetch()),
    trips,
  };
};
