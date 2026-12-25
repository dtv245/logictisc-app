import { useMemo } from "react";

import { useRouteEstimate } from "@/hooks/useRouteEstimate";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import type { DispatchMapVehicleInput } from "@/types/tms-flow/mapbox.types";
import { toShipmentRouteLine } from "@/utils/tms-flow/map";

interface UseLiveTrackingRouteOptions {
  locatedTrucks: TruckResponse[];
  selectedLoad: TmsShipmentView | undefined;
  selectedTruck: TruckResponse | undefined;
}

/** Tuyến từ vị trí xe tới điểm kế tiếp và dữ liệu xe cho bản đồ. */
export const useLiveTrackingRoute = ({
  locatedTrucks,
  selectedLoad,
  selectedTruck,
}: UseLiveTrackingRouteOptions) => {
  const isEnRoute = selectedLoad?.status === "in_transit";
  const truckLatitude = selectedTruck?.currentLocationLatitude;
  const truckLongitude = selectedTruck?.currentLocationLongitude;
  const originLatitude = selectedLoad?.originLatitude;
  const originLongitude = selectedLoad?.originLongitude;
  const destinationLatitude = selectedLoad?.destinationLatitude;
  const destinationLongitude = selectedLoad?.destinationLongitude;
  const routeOrigin = useMemo(() => {
    if (
      isEnRoute &&
      truckLatitude != null &&
      truckLongitude != null
    ) {
      return {
        latitude: truckLatitude,
        longitude: truckLongitude,
      };
    }
    return originLatitude != null && originLongitude != null
      ? { latitude: originLatitude, longitude: originLongitude }
      : null;
  }, [isEnRoute, originLatitude, originLongitude, truckLatitude, truckLongitude]);
  const routeDestination = useMemo(
    () =>
      destinationLatitude != null && destinationLongitude != null
        ? { latitude: destinationLatitude, longitude: destinationLongitude }
        : null,
    [destinationLatitude, destinationLongitude],
  );
  const routeOptions = useMemo(() => ({ includeGeometry: true }), []);
  const routeQuery = useRouteEstimate(routeOrigin, routeDestination, routeOptions);

  const distanceRemainingKm = useMemo(() => {
    if (
      selectedTruck?.currentLocationLatitude == null ||
      selectedTruck.currentLocationLongitude == null ||
      selectedLoad?.destinationLatitude == null ||
      selectedLoad.destinationLongitude == null
    ) {
      return null;
    }
    const R = 6371;
    const dLat = ((selectedLoad.destinationLatitude - selectedTruck.currentLocationLatitude) * Math.PI) / 180;
    const dLon = ((selectedLoad.destinationLongitude - selectedTruck.currentLocationLongitude) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((selectedTruck.currentLocationLatitude * Math.PI) / 180) *
        Math.cos((selectedLoad.destinationLatitude * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  }, [selectedLoad, selectedTruck]);

  const routeLines = useMemo(
    () => toShipmentRouteLine(selectedLoad, routeQuery.estimate?.coordinates),
    [selectedLoad, routeQuery.estimate?.coordinates],
  );
  const activeRouteCoordinates = useMemo(
    () => routeLines[0]?.coordinates ?? [],
    [routeLines],
  );

  const mapVehicles = useMemo<DispatchMapVehicleInput[]>(
    () => locatedTrucks.map((truck) => ({
      id: truck.id,
      number: truck.number,
      licensePlate: truck.licensePlate,
      mainDriverName: truck.mainDriverName,
      status: truck.status,
      currentLocationLatitude: truck.currentLocationLatitude,
      currentLocationLongitude: truck.currentLocationLongitude,
    })),
    [locatedTrucks],
  );

  return {
    activeRouteCoordinates,
    distanceRemainingKm,
    isEnRoute,
    mapVehicles,
    routeLines,
    routeQuery,
  };
};
