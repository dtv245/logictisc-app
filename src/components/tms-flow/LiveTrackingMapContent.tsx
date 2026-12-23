import { memo } from "react";

import { DispatchMapLayers } from "@/components/map/DispatchMapLayers";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import type { DispatchMapVehicleInput } from "@/types/tms-flow/mapbox.types";

interface LiveTrackingMapContentProps {
  vehicles: readonly DispatchMapVehicleInput[];
  load?: TmsShipmentView;
  routeCoordinates: readonly [number, number][];
  routeLoading: boolean;
  routeError: boolean;
  selectedTruck?: TruckResponse;
  onVehicleSelect: (id: string) => void;
  autoFitVehicle?: boolean;
  anchorOriginToPickup: boolean;
}

export const LiveTrackingMapContent = memo(function LiveTrackingMapContent({
  vehicles,
  load,
  routeCoordinates,
  routeLoading,
  routeError,
  selectedTruck,
  onVehicleSelect,
  autoFitVehicle = true,
  anchorOriginToPickup,
}: LiveTrackingMapContentProps) {
  return (
    <DispatchMapLayers
      autoFitVehicle={autoFitVehicle}
      anchorOriginToPickup={anchorOriginToPickup}
      focusVehicleId={selectedTruck?.id}
      isRouteError={routeError}
      isRouteLoading={routeLoading}
      load={load}
      onVehicleSelect={onVehicleSelect}
      routeCoordinates={routeCoordinates}
      vehicles={vehicles}
    />
  );
});
