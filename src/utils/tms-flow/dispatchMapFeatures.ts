/**
 * SPLIT-02: pure data helpers for the dispatch map — GeoJSON sources, vehicle
 * status symbols/colours and HTML escaping for popups.
 */
import { vehicleIconId } from "@/lib/mapbox/mapIcons";
import type { StatusTone } from "@/types/status.types";
import type { DispatchMapVehiclePoint, MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import { statusTone } from "@/utils/status/statusTone";

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function statusSymbol(status: DispatchMapVehiclePoint["displayStatus"]): string {
  if (status === "signal_lost") return "▲";
  if (status === "available") return "✓";
  return "■";
}

/** Chữ trạng thái trong khung thông tin: cùng tông với nhãn trong bảng, đổi theo nền sáng, tối của app. */
const TONE_TEXT: Record<StatusTone, string> = {
  error: "var(--color-error-text)",
  moving: "var(--color-info-text)",
  neutral: "var(--color-neutral-text)",
  processing: "var(--color-info-text)",
  success: "var(--color-success-text)",
  suggestion: "var(--color-text)",
  urgent: "var(--color-error-text)",
  warning: "var(--color-warning-text)",
};

export const statusTextColor = (status: DispatchMapVehiclePoint["displayStatus"]): string =>
  TONE_TEXT[statusTone(status, "trucks")];

export function buildRouteFeatureCollection(
  coordinates: MapboxLngLat[],
  isFallbackStraightLine: boolean,
): GeoJSON.FeatureCollection<GeoJSON.LineString> {
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    return { type: "FeatureCollection", features: [] };
  }
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          mode: isFallbackStraightLine ? "dashed" : "driving",
        },
        geometry: {
          type: "LineString",
          coordinates,
        },
      },
    ],
  };
}

export function buildVehiclesFeatureCollection(
  vehicles: DispatchMapVehiclePoint[],
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: vehicles.map((v) => ({
      type: "Feature",
      properties: {
        id: v.id,
        licensePlate: v.licensePlate,
        driverName: v.driverName ?? "",
        displayStatus: v.displayStatus,
        updatedAt: v.updatedAt ?? "",
        isAssigned: v.isAssignedToSelectedLoad ? 1 : 0,
        // Read by the shared icon layers (vehicleIconLayer / vehicleHeadingLayer).
        status: vehicleIconId(v.displayStatus).slice("vehicle-".length),
        plate: v.licensePlate,
        ...(typeof v.heading === "number" && Number.isFinite(v.heading)
          ? { heading: ((v.heading % 360) + 360) % 360 }
          : {}),
      },
      geometry: {
        type: "Point",
        coordinates: [v.lng, v.lat],
      },
    })),
  };
}
