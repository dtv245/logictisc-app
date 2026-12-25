/** Điểm lấy/giao của lô và khung nhìn bao trọn các điểm. */
import type {
  DispatchMapStopInfo,
  MapboxBoundsBox,
  MapboxCoordinatePoint,
  MapboxLngLat,
} from "@/types/tms-flow/mapbox.types";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import { isValidCoordinatePair } from "@/utils/tms-flow/mapbox";

/**
 * Trích xuất thông tin điểm lấy hàng (A) và điểm giao hàng (B) từ lô được chọn.
 */
export type DispatchLoadStopSource = Partial<
  Pick<
    TmsShipmentView,
    | "id"
    | "number"
    | "name"
    | "originCity"
    | "destinationCity"
    | "originAddress"
    | "destinationAddress"
    | "originLatitude"
    | "originLongitude"
    | "destinationLatitude"
    | "destinationLongitude"
    | "assignedTruckId"
    | "assignedTruckNumber"
    | "status"
    | "deliveredAt"
  >
> & {
  origin?: string;
  destination?: string;
  pickupAddress?: string;
  deliveryAddress?: string;
  pickupLat?: number | null;
  pickupLng?: number | null;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
};

/**
 * Trích xuất thông tin điểm lấy hàng (A) và điểm giao hàng (B) từ lô được chọn.
 */
export function extractLoadStopInfo(load?: DispatchLoadStopSource | null): {
  pickup: DispatchMapStopInfo;
  delivery: DispatchMapStopInfo;
} | null {
  if (!load) {
    return null;
  }

  const rawPickupLat = load.originLatitude ?? load.pickupLat ?? null;
  const rawPickupLng = load.originLongitude ?? load.pickupLng ?? null;
  const rawDeliveryLat = load.destinationLatitude ?? load.deliveryLat ?? null;
  const rawDeliveryLng = load.destinationLongitude ?? load.deliveryLng ?? null;

  const pickupHasCoords = isValidCoordinatePair(rawPickupLat, rawPickupLng);
  const deliveryHasCoords = isValidCoordinatePair(rawDeliveryLat, rawDeliveryLng);

  const originLabel = load.originCity || load.origin || "Điểm lấy hàng";
  const destinationLabel = load.destinationCity || load.destination || "Điểm giao hàng";
  // Display only: a delivered load has both stops done; a load in transit has been picked up.
  const delivered = load.status === "delivered" || Boolean(load.deliveredAt);
  const pickedUp = delivered || load.status === "in_transit";

  return {
    pickup: {
      kind: "pickup",
      badge: "A",
      label: originLabel,
      address: load.originAddress || load.pickupAddress || originLabel,
      lat: pickupHasCoords ? (rawPickupLat as number) : null,
      lng: pickupHasCoords ? (rawPickupLng as number) : null,
      hasValidCoordinates: pickupHasCoords,
      ...(pickedUp ? { done: true } : {}),
    },
    delivery: {
      kind: "delivery",
      badge: "B",
      label: destinationLabel,
      address: load.destinationAddress || load.deliveryAddress || destinationLabel,
      lat: deliveryHasCoords ? (rawDeliveryLat as number) : null,
      lng: deliveryHasCoords ? (rawDeliveryLng as number) : null,
      hasValidCoordinates: deliveryHasCoords,
      ...(delivered ? { done: true } : {}),
    },
  };
}

/**
 * Tính khung nhìn (bounding box) bao gồm điểm A, điểm B, tuyến đường và xe được gán cho lô (nếu có).
 */
export function computeDispatchMapBounds(params: {
  pickup?: MapboxCoordinatePoint | null;
  delivery?: MapboxCoordinatePoint | null;
  routeCoordinates?: MapboxLngLat[];
  assignedVehicle?: MapboxCoordinatePoint | null;
  fallbackVehicles?: MapboxCoordinatePoint[];
}): MapboxBoundsBox | null {
  const points: MapboxLngLat[] = [];

  if (params.pickup && isValidCoordinatePair(params.pickup.lat, params.pickup.lng)) {
    points.push([params.pickup.lng, params.pickup.lat]);
  }
  if (params.delivery && isValidCoordinatePair(params.delivery.lat, params.delivery.lng)) {
    points.push([params.delivery.lng, params.delivery.lat]);
  }
  if (Array.isArray(params.routeCoordinates)) {
    for (const [lng, lat] of params.routeCoordinates) {
      if (isValidCoordinatePair(lat, lng)) {
        points.push([lng, lat]);
      }
    }
  }
  if (params.assignedVehicle && isValidCoordinatePair(params.assignedVehicle.lat, params.assignedVehicle.lng)) {
    points.push([params.assignedVehicle.lng, params.assignedVehicle.lat]);
  }

  if (points.length === 0 && Array.isArray(params.fallbackVehicles)) {
    for (const v of params.fallbackVehicles) {
      if (isValidCoordinatePair(v.lat, v.lng)) {
        points.push([v.lng, v.lat]);
      }
    }
  }

  if (points.length === 0) {
    return null;
  }

  let west = points[0][0];
  let east = points[0][0];
  let south = points[0][1];
  let north = points[0][1];

  for (const [lng, lat] of points) {
    if (lng < west) west = lng;
    if (lng > east) east = lng;
    if (lat < south) south = lat;
    if (lat > north) north = lat;
  }

  const minSpan = 0.008;
  if (Math.abs(east - west) < minSpan) {
    west -= minSpan / 2;
    east += minSpan / 2;
  }
  if (Math.abs(north - south) < minSpan) {
    south -= minSpan / 2;
    north += minSpan / 2;
  }

  return { west, south, east, north };
}
