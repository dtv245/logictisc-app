/**
 * Finds the open trip that carries a given load.
 *
 * Uses the read-only `loadId` filter on `GET /api/trips` (added with
 * `feat(api): find trips by load`). Older backends ignore unknown query params
 * and would return every trip, so the chosen candidate is verified against its
 * own stops before it is exposed as a link: a wrong "Chuyến xe" target is worse
 * than no link. Verification also fails closed when the user cannot read trips.
 */

import { useCustom } from "@refinedev/core";

import { TRIP_EXECUTION_ENDPOINTS } from "@/api/trips/tripExecution.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { ApiError } from "@/types/api.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { selectTripForLoad } from "@/utils/tms-flow/tripForLoad";

import { tmsEndpoints } from "@/api/tms-flow/tmsFlow.api";

interface TripCollection {
  items?: Trip[];
}

export interface UseTripsForLoadResult {
  /** Verified trip (contains the load) or null. */
  trip: Trip | null;
  isLoading: boolean;
  isError: boolean;
}

export interface UseTripCandidatesForLoadResult {
  /** Trips the server returned for `?loadId=` (not yet verified against their stops). */
  trips: Trip[];
  isLoading: boolean;
  isError: boolean;
  error: ApiError | null;
  refetch: () => void;
}

/**
 * The `GET /api/trips?loadId=` list on its own. Shares its query key with
 * `useTripsForLoad`, so screens that only need the count or the list do not
 * fetch twice. Callers must still verify a trip against its stops before
 * showing assignment data for it.
 */
export const useTripCandidatesForLoad = (
  loadId?: string | null,
  options: { enabled?: boolean } = {},
): UseTripCandidatesForLoadResult => {
  const { tenant } = useCurrentTenant();
  const enabled = Boolean(loadId && tenant?.tenantKey) && options.enabled !== false;
  const listQuery = useCustom<TripCollection, ApiError>({
    url: tmsEndpoints.trips,
    method: "get",
    config: {
      query: {
        loadId,
        page: 1,
        pageSize: 20,
        // `dispatchedAt` is not an allowed server sort field; the selection
        // rule sorts the (bounded) result set client-side instead.
      },
    },
    queryOptions: {
      enabled,
      retry: false,
      queryKey: ["tms", tenant?.tenantKey, "trips-by-load", loadId],
      staleTime: 30_000,
    },
    errorNotification: false,
  });
  return {
    trips: listQuery.data?.data?.items ?? [],
    isLoading: enabled && listQuery.isLoading,
    isError: listQuery.isError,
    error: (listQuery.error as ApiError | null) ?? null,
    refetch: () => void listQuery.refetch(),
  };
};

export const useTripsForLoad = (
  loadId?: string | null,
): UseTripsForLoadResult => {
  const { tenant } = useCurrentTenant();
  const enabled = Boolean(loadId && tenant?.tenantKey);
  const listQuery = useTripCandidatesForLoad(loadId);

  const trips = listQuery.trips;
  const candidate = selectTripForLoad(trips);

  const stopsQuery = useCustom<TripStopExecution[], ApiError>({
    url: TRIP_EXECUTION_ENDPOINTS.stops(candidate?.id ?? ""),
    method: "get",
    config: { query: { page: 1, pageSize: 100 } },
    queryOptions: {
      enabled: enabled && Boolean(candidate?.id),
      retry: false,
      queryKey: [
        "tms",
        tenant?.tenantKey,
        "trip-stops-for-load",
        candidate?.id,
        loadId,
      ],
    },
    errorNotification: false,
  });

  const stops = stopsQuery.data?.data ?? [];
  const verified =
    candidate && stops.some((stop) => stop.loadId === loadId) ? candidate : null;

  return {
    trip: verified,
    isLoading: listQuery.isLoading || stopsQuery.isLoading,
    isError: listQuery.isError || stopsQuery.isError,
  };
};
