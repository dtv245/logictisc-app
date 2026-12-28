/**
 * SPLIT-02: pure data helpers for the dispatch map — GeoJSON sources, vehicle
 * status symbols/colours and HTML escaping for popups.
 */
import { theme, type GlobalToken } from "antd";

import { vehicleIconId } from "@/lib/mapbox/mapIcons";
import type { DispatchMapVehiclePoint, MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import { statusColors as toneColors } from "@/utils/status/statusPalette";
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

/** Popup của Mapbox luôn nền trắng, nên lấy bảng màu sáng dù app đang ở chế độ tối. */
const LIGHT_TOKEN = theme.getDesignToken() as GlobalToken;

/**
 * Popup colours of a vehicle status: the same tone as its label in tables, so the text stays
 * readable (the solid gold of a maintenance icon is not, on white).
 */
export function statusColors(status: DispatchMapVehiclePoint["displayStatus"]): {
  bg: string;
  border: string;
  text: string;
} {
  const { background, border, text } = toneColors(statusTone(status, "trucks"), LIGHT_TOKEN);
  return { bg: background, border, text };
}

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
