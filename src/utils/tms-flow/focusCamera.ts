/**
 * Camera plan for "focus the selected vehicle", shared by Điều phối, Duyệt AI and
 * Theo dõi xe. Pure: it only decides where the camera goes; useFocusVehicle moves it.
 */

export type LngLat = readonly [number, number];

export interface FocusInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface FocusTarget {
  vehicle?: LngLat | null;
  pickup?: LngLat | null;
  dropoff?: LngLat | null;
  route?: readonly LngLat[];
  /**
   * "vehicle": fly to the vehicle even when stops are known (live tracking, truck view).
   * "fit": frame vehicle + A + B (+ route) when there is more than one point.
   */
  mode?: "vehicle" | "fit";
  /** Other vehicles; in "vehicle" mode the zoom is raised until the nearest one separates. */
  neighbours?: readonly LngLat[];
  /** Shown when there is no vehicle and no stop (e.g. no load selected): frame them all. */
  overview?: readonly LngLat[];
}

export interface FocusPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export type FocusCameraPlan =
  | { kind: "fly"; center: [number, number]; zoom: number; padding: FocusPadding; duration: number }
  | { kind: "fit"; bounds: [[number, number], [number, number]]; padding: FocusPadding; maxZoom: number; duration: number };

export const FOCUS_DURATION_MS = 800;
export const FOCUS_VEHICLE_ZOOM = 11;
const FOCUS_MAX_ZOOM = 15;
const FIT_MAX_ZOOM = 13.5;
const PANEL_GAP = 40;
const MIN_TOP = 90;
/** Two vehicle icons (34px) plus their plate labels stay apart at this distance. */
const SEPARATION_PX = 64;
/** Metres per pixel at zoom 0 on the equator for Mapbox's 512px tiles. */
const METERS_PER_PX_Z0 = 78271.517;

const isValid = (point: LngLat | null | undefined): point is LngLat =>
  Array.isArray(point) &&
  Number.isFinite(point[0]) &&
  Number.isFinite(point[1]) &&
  Math.abs(point[0]) <= 180 &&
  Math.abs(point[1]) <= 90 &&
  !(point[0] === 0 && point[1] === 0);

/** Open panel + 40px on every side; the top keeps room for the tab bar even when it is short. */
export function focusPadding(insets: FocusInsets): FocusPadding {
  return {
    top: Math.max(insets.top + PANEL_GAP, MIN_TOP),
    right: insets.right + PANEL_GAP,
    bottom: insets.bottom + PANEL_GAP,
    left: insets.left + PANEL_GAP,
  };
}

function distanceMeters(a: LngLat, b: LngLat): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Lowest zoom (≥ min) at which the nearest neighbour sits at least SEPARATION_PX away,
 * capped at max so two trucks parked together do not zoom to street level.
 */
export function separationZoom(
  target: LngLat,
  neighbours: readonly LngLat[] = [],
  { min = FOCUS_VEHICLE_ZOOM, max = FOCUS_MAX_ZOOM }: { min?: number; max?: number } = {},
): number {
  const distances = neighbours
    .filter(isValid)
    .map((point) => distanceMeters(target, point))
    .filter((meters) => meters > 0);
  if (distances.length === 0) return min;
  const nearest = Math.min(...distances);
  const metersPerPxAtZ0 = METERS_PER_PX_Z0 * Math.cos((target[1] * Math.PI) / 180);
  const zoom = Math.log2((metersPerPxAtZ0 * SEPARATION_PX) / nearest);
  return Math.min(max, Math.max(min, Math.round(zoom * 4) / 4));
}

export function planFocusCamera(target: FocusTarget, insets: FocusInsets): FocusCameraPlan | null {
  const padding = focusPadding(insets);
  const vehicle = isValid(target.vehicle) ? target.vehicle : null;

  if (vehicle && target.mode === "vehicle") {
    return {
      kind: "fly",
      center: [vehicle[0], vehicle[1]],
      zoom: separationZoom(vehicle, target.neighbours),
      padding,
      duration: FOCUS_DURATION_MS,
    };
  }

  const stops = [target.pickup, target.dropoff].filter(isValid);
  const route = (target.route ?? []).filter(isValid);
  let points: LngLat[] = [...(vehicle ? [vehicle] : []), ...stops, ...route];
  if (points.length === 0) points = (target.overview ?? []).filter(isValid);
  if (points.length === 0) return null;

  if (vehicle && stops.length === 0 && route.length === 0) {
    return { kind: "fly", center: [vehicle[0], vehicle[1]], zoom: FOCUS_VEHICLE_ZOOM, padding, duration: FOCUS_DURATION_MS };
  }

  const west = Math.min(...points.map((point) => point[0]));
  const east = Math.max(...points.map((point) => point[0]));
  const south = Math.min(...points.map((point) => point[1]));
  const north = Math.max(...points.map((point) => point[1]));
  if (east - west < 1e-6 && north - south < 1e-6) {
    return { kind: "fly", center: [west, south], zoom: FOCUS_VEHICLE_ZOOM, padding, duration: FOCUS_DURATION_MS };
  }
  return {
    kind: "fit",
    bounds: [[west, south], [east, north]],
    padding,
    maxZoom: FIT_MAX_ZOOM,
    duration: FOCUS_DURATION_MS,
  };
}
