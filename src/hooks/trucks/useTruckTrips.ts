/** Chuyến của một xe: chuyến đang chạy và số chuyến, số km của tháng này. */
import { useCan, useList } from "@refinedev/core";
import { useMemo } from "react";

import type { ApiError } from "@/types/api.types";
import type { Trip } from "@/types/trips/trip.types";
import { summarizeTruckTrips } from "@/utils/trucks/truckTrips";

const NO_TRIPS: Trip[] = [];

export const useTruckTrips = (truckId: string | undefined) => {
  const canList = useCan({ action: "list", resource: "trips" }).data?.can === true;
  const query = useList<Trip, ApiError>({
    errorNotification: false,
    filters: [{ field: "truckId", operator: "eq", value: truckId }],
    pagination: { current: 1, pageSize: 100 },
    queryOptions: { enabled: canList && Boolean(truckId), retry: false },
    resource: "trips",
  });
  const trips = query.data?.data ?? NO_TRIPS;

  return {
    canList,
    isError: query.isError,
    isLoading: query.isLoading,
    refetch: () => void query.refetch(),
    trips,
    ...useMemo(() => summarizeTruckTrips(trips, new Date()), [trips]),
  };
};
