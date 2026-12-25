import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import type { DispatchMapLayersProps } from "@/components/map/dispatchMapLayers.types";
import { DispatchMapState } from "@/components/map/DispatchMapState";
import { useDispatchMapSources } from "@/components/map/useDispatchMapSources";
import { useFocusVehicle } from "@/components/map/useFocusVehicle";
import { VehicleLayer } from "@/components/map/VehicleLayer";
import type { VehicleLayerItem } from "@/components/map/vehicleLayer.types";
import { isStalePositionForLoad, resolveFocusVehicle } from "@/components/map/vehicleLayer.utils";
import type { DispatchMapVehicleInput } from "@/types/tms-flow/mapbox.types";
import { extractLoadStopInfo } from "@/utils/tms-flow/mapboxLoadStops";
import { normalizeDispatchMapVehicles } from "@/utils/tms-flow/mapbox";

function createVehicleItems(vehicles: readonly DispatchMapVehicleInput[]): VehicleLayerItem[] {
  return normalizeDispatchMapVehicles([...vehicles]).map((vehicle) => ({
    id: vehicle.id,
    lng: vehicle.lng,
    lat: vehicle.lat,
    bearing: vehicle.heading,
    // Out-of-service, maintenance and signal-lost trucks keep their own icon; only
    // otherwise does speed decide between moving and idle.
    status:
      vehicle.displayStatus === "signal_lost" ||
      vehicle.displayStatus === "maintenance" ||
      vehicle.displayStatus === "out_of_service"
        ? vehicle.displayStatus
        : typeof vehicle.speedKmh === "number" && vehicle.speedKmh > 0
          ? "moving"
          : vehicle.displayStatus === "in_use"
            ? "moving"
            : vehicle.displayStatus === "available"
              ? "idle"
              : vehicle.speedKmh === 0
                ? "idle"
                : "unknown",
    label: vehicle.licensePlate,
    code: vehicle.truckNumber,
    updatedAt: vehicle.updatedAt,
  }));
}

const toLngLat = (point?: { hasValidCoordinates: boolean; lat: number | null; lng: number | null } | null) =>
  point?.hasValidCoordinates && point.lat != null && point.lng != null ? ([point.lng, point.lat] as const) : null;

export function DispatchMapLayers(props: DispatchMapLayersProps) {
  const { t } = useTranslation();
  const { load, vehicles, routeCoordinates, focusVehicleId, focusVehicleNumber, autoFitVehicle, otherVehicles = "dim" } = props;
  const stopInfo = useMemo(() => extractLoadStopInfo(load), [load]);
  const vehicleItems = useMemo(() => createVehicleItems(vehicles), [vehicles]);
  const assignedVehicle = resolveFocusVehicle(vehicleItems, { focusVehicleId, focusVehicleNumber, load });
  const selectedVehicleId = assignedVehicle?.id;
  // Điều phối: once a load is open, only its own truck stays on the map.
  const shownVehicles = useMemo(
    () =>
      (otherVehicles === "hide" && load
        ? vehicleItems.filter((vehicle) => vehicle.id === selectedVehicleId)
        : vehicleItems
      ).map((vehicle) =>
        vehicle.id === selectedVehicleId && isStalePositionForLoad(vehicle, load)
          ? {
              ...vehicle,
              stale: true,
              label: `${vehicle.label ?? vehicle.id} · ${t("tmsDispatch.map.staleLocationShort")}`,
            }
          : vehicle,
      ),
    [load, otherVehicles, selectedVehicleId, t, vehicleItems],
  );

  useDispatchMapSources(props);

  const pickup = load ? toLngLat(stopInfo?.pickup) : null;
  const dropoff = load ? toLngLat(stopInfo?.delivery) : null;
  const vehiclePoint = assignedVehicle ? ([assignedVehicle.lng, assignedVehicle.lat] as const) : null;
  const mode = autoFitVehicle ? "vehicle" : "fit";
  const hasRoute = Boolean(load) && routeCoordinates.length > 1;
  useFocusVehicle({
    focusKey: [
      selectedVehicleId ?? "",
      load?.id ?? "",
      pickup?.join(",") ?? "",
      dropoff?.join(",") ?? "",
      hasRoute ? routeCoordinates.length : 0,
      mode,
      vehiclePoint ? "located" : "",
      load || vehiclePoint ? "" : vehicleItems.length > 0,
    ].join("|"),
    vehicle: vehiclePoint,
    pickup,
    dropoff,
    route: hasRoute ? routeCoordinates : [],
    mode,
    neighbours: shownVehicles
      .filter((vehicle) => vehicle.id !== selectedVehicleId)
      .map((vehicle) => [vehicle.lng, vehicle.lat] as const),
    overview: shownVehicles.map((vehicle) => [vehicle.lng, vehicle.lat] as const),
  });

  return (
    <>
      <VehicleLayer
        onSelect={props.onVehicleSelect}
        vehicles={shownVehicles}
        selectedId={selectedVehicleId}
      />
      <DispatchMapState {...props} />
    </>
  );
}
