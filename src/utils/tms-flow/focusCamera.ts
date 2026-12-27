/** Khung nhìn chứa đủ các điểm cần xem; một điểm thì bay tới điểm đó. */
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";

export interface MapPadding {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

export type FocusCameraPlan =
  | { kind: "fly"; center: MapboxLngLat; zoom: number }
  | { kind: "fit"; bounds: [MapboxLngLat, MapboxLngLat]; maxZoom: number };

const POINT_ZOOM = 11;
const FIT_MAX_ZOOM = 13.5;
const SAME_POINT_DEGREES = 1e-6;

export const planFocusCamera = (points: readonly MapboxLngLat[]): FocusCameraPlan | null => {
  if (points.length === 0) return null;
  let [west, south] = points[0];
  let [east, north] = points[0];
  // Tuyến đường có hàng nghìn điểm, không trải ra tham số của Math.min được.
  for (const [longitude, latitude] of points) {
    west = Math.min(west, longitude);
    east = Math.max(east, longitude);
    south = Math.min(south, latitude);
    north = Math.max(north, latitude);
  }
  return east - west < SAME_POINT_DEGREES && north - south < SAME_POINT_DEGREES
    ? { kind: "fly", center: [west, south], zoom: POINT_ZOOM }
    : { kind: "fit", bounds: [[west, south], [east, north]], maxZoom: FIT_MAX_ZOOM };
};
