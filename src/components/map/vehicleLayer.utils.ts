import { vehicleIconId } from "@/lib/mapbox/mapIcons";
import { isValidCoordinatePair } from "@/utils/tms-flow/mapbox";
import type { DispatchLoadStopSource } from "@/utils/tms-flow/mapboxLoadStops";

import type {
  VehicleFeatureCollection,
  VehicleFeatureProperties,
  VehicleIconStatus,
  VehicleLayerItem,
  VehicleLayerStatus,
  VehiclePosition,
} from "@/components/map/vehicleLayer.types";

export const DEFAULT_VEHICLE_MODEL_URI = "/models/truck.glb";
const MAX_FEATURES = 5_000;
const VEHICLE_ICON_PREFIX = "vehicle-";

/** Maps a caller's vehicle state onto the icon set's status ("moving" → "in_use", …). */
export function toVehicleIconStatus(status: VehicleLayerStatus | null | undefined): VehicleIconStatus {
  return vehicleIconId(status).slice(VEHICLE_ICON_PREFIX.length) as VehicleIconStatus;
}

function normalizeHeading(bearing: number | null | undefined): number | undefined {
  return typeof bearing === "number" && Number.isFinite(bearing) ? ((bearing % 360) + 360) % 360 : undefined;
}

export function buildVehicleFeatureCollection(
  vehicles: VehicleLayerItem[],
  selectedId?: string,
  positions?: Map<string, VehiclePosition>,
): VehicleFeatureCollection {
  // Dim the others only when the selected vehicle is actually on the map.
  const hasSelection = Boolean(selectedId) && vehicles.some((vehicle) => vehicle.id === selectedId);
  return {
    type: "FeatureCollection",
    features: vehicles
      .slice(0, MAX_FEATURES)
      .filter((vehicle) => Boolean(vehicle.id) && isValidCoordinatePair(vehicle.lat, vehicle.lng))
      .map((vehicle) => {
        const position = positions?.get(vehicle.id) ?? vehicle;
        const heading = normalizeHeading(vehicle.bearing);
        const properties: VehicleFeatureProperties = {
          id: vehicle.id,
          status: toVehicleIconStatus(vehicle.status),
          plate: vehicle.label || vehicle.id,
          code: vehicle.code ?? "",
          updatedAt: vehicle.updatedAt ?? "",
          stale: vehicle.stale === true,
          selected: vehicle.id === selectedId,
          dimmed: hasSelection && vehicle.id !== selectedId,
          modelRotation: [0, 0, heading ?? 0],
          modelUri: vehicle.modelUri || DEFAULT_VEHICLE_MODEL_URI,
        };
        // The heading arrow layer filters on `has heading`: no heading, no arrow.
        if (heading !== undefined) properties.heading = heading;

        return {
          type: "Feature",
          id: vehicle.id,
          geometry: { type: "Point", coordinates: [position.lng, position.lat] },
          properties,
        };
      }),
  };
}

/**
 * The vehicle to focus, in a fixed order: the explicit id, then the explicit
 * number (fleet code or plate), then the load's own truck. One find() over all four
 * returned whichever matched first in list order, so a load's current truck could
 * win over the AI-suggested one.
 */
export function resolveFocusVehicle(
  items: readonly VehicleLayerItem[],
  {
    focusVehicleId,
    focusVehicleNumber,
    load,
  }: {
    focusVehicleId?: string | null;
    focusVehicleNumber?: string | null;
    load?: DispatchLoadStopSource | null;
  },
): VehicleLayerItem | undefined {
  const byNumber = (value?: string | null) => {
    const wanted = value?.trim().toLowerCase();
    if (!wanted) return undefined;
    return items.find(
      (vehicle) => vehicle.code?.toLowerCase() === wanted || vehicle.label?.toLowerCase() === wanted,
    );
  };
  return (
    (focusVehicleId ? items.find((vehicle) => vehicle.id === focusVehicleId) : undefined) ??
    byNumber(focusVehicleNumber) ??
    (load?.assignedTruckId ? items.find((vehicle) => vehicle.id === load.assignedTruckId) : undefined) ??
    byNumber(load?.assignedTruckNumber)
  );
}

/** Within this distance of A the truck is "still at the pickup point". */
const AT_PICKUP_METERS = 500;

/**
 * A delivered load whose truck still sits at the pickup point: the position the
 * backend holds predates the delivery. Trucks carry no position timestamp, so this
 * is the one staleness signal the data supports.
 */
export function isStalePositionForLoad(
  vehicle: Pick<VehicleLayerItem, "lng" | "lat">,
  load?: DispatchLoadStopSource | null,
): boolean {
  if (!load || (load.status !== "delivered" && !load.deliveredAt)) return false;
  const { originLatitude: lat, originLongitude: lng } = load;
  if (!isValidCoordinatePair(lat, lng)) return false;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(vehicle.lat - (lat as number));
  const dLng = toRad(vehicle.lng - (lng as number));
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat as number)) * Math.cos(toRad(vehicle.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h))) <= AT_PICKUP_METERS;
}
