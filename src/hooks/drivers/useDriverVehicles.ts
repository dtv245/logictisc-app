/** Xe mỗi tài xế đang giữ, kèm chuyến đang mở của xe đó. */
import { useCan } from "@refinedev/core";
import { useMemo } from "react";

import { useTmsTrucks } from "@/hooks/tms-flow/useTmsQueries";
import { useTripsByStatus } from "@/hooks/tms-flow/useTripsByStatus";
import type { FleetVehicle } from "@/types/tms-flow/fleet.types";
import { buildFleet } from "@/utils/tms-flow/fleet";

export interface DriverVehicle {
  isCoDriver: boolean;
  vehicle: FleetVehicle;
}

export const useDriverVehicles = () => {
  const canListTrucks = useCan({ action: "list", resource: "trucks" }).data?.can === true;
  const canListTrips = useCan({ action: "list", resource: "trips" }).data?.can === true;
  const trucks = useTmsTrucks({ enabled: canListTrucks });
  const running = useTripsByStatus("IN_PROGRESS", canListTrips);
  const dispatched = useTripsByStatus("ACTIVE", canListTrips);

  const byDriver = useMemo(() => {
    const trips = [...(running.data?.data ?? []), ...(dispatched.data?.data ?? [])];
    const vehicles = buildFleet(trucks.data?.items ?? [], trips, {});
    const found = new Map<string, DriverVehicle>();
    for (const vehicle of vehicles) {
      const { mainDriverId, secondaryDriverId } = vehicle.truck;
      if (mainDriverId) found.set(mainDriverId, { isCoDriver: false, vehicle });
      if (secondaryDriverId && !found.has(secondaryDriverId)) found.set(secondaryDriverId, { isCoDriver: true, vehicle });
    }
    return found;
  }, [dispatched.data, running.data, trucks.data]);

  return {
    byDriver,
    isLoading: canListTrucks && trucks.isLoading,
    refetch: () => void Promise.all([trucks.refetch(), running.refetch(), dispatched.refetch()]),
    vehicles: useMemo(() => [...byDriver.values()].map(({ vehicle }) => vehicle), [byDriver]),
  };
};
