import type { DispatchMapVehicleStatus } from "@/types/tms-flow/mapbox.types";

/**
 * Vehicle state as callers know it: the motion shorthand ("moving" / "idle") or the
 * truck's own dispatch status, which keeps maintenance / out-of-service / signal-lost
 * trucks distinguishable on the map.
 */
export type VehicleLayerStatus = "moving" | "idle" | "unknown" | DispatchMapVehicleStatus;

/** Normalized status written to each feature; selects the icon `ceta-vehicle-<status>`. */
export type VehicleIconStatus =
  | "in_use"
  | "available"
  | "delayed"
  | "maintenance"
  | "out_of_service"
  | "signal_lost"
  | "unknown";

export interface VehicleLayerItem {
  id: string;
  lng: number;
  lat: number;
  bearing?: number | null;
  status: VehicleLayerStatus;
  modelUri?: string;
  label?: string;
  /** Fleet code (e.g. TRK-020), shown beside the plate in the hover tooltip. */
  code?: string | null;
  /** ISO time the position was recorded, when the source provides it. */
  updatedAt?: string | null;
  /** The recorded position is known to predate the latest event (e.g. delivery). */
  stale?: boolean;
}

export interface VehiclePosition {
  lng: number;
  lat: number;
}

export interface VehicleFeatureProperties {
  id: string;
  status: VehicleIconStatus;
  /** Degrees clockwise from north; absent when the vehicle reports no heading. */
  heading?: number;
  plate: string;
  /** Fleet code; empty string when unknown (GeoJSON properties stay primitive). */
  code: string;
  /** ISO time of the recorded position; empty string when unknown. */
  updatedAt: string;
  stale: boolean;
  selected: boolean;
  /** Another vehicle is selected: drawn faint and without its plate label. */
  dimmed: boolean;
  modelRotation: [number, number, number];
  modelUri: string;
}

export interface VehicleFeatureCollection {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    id: string;
    geometry: { type: "Point"; coordinates: [number, number] };
    properties: VehicleFeatureProperties;
  }>;
}
