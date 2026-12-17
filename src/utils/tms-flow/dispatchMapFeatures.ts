/**
 * SPLIT-02: pure data helpers for the dispatch map — GeoJSON sources, vehicle
 * status symbols/colours and HTML escaping for popups.
 */
import type { DispatchMapVehiclePoint, MapboxLngLat } from "@/types/tms-flow/mapbox.types";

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

export function statusColors(status: DispatchMapVehiclePoint["displayStatus"]): {
  bg: string;
  border: string;
  text: string;
} {
  if (status === "available") {
    return { bg: "#dcfce7", border: "#15803d", text: "#14532d" };
  }
  if (status === "in_use") {
    return { bg: "#dbeafe", border: "#1d4ed8", text: "#1e3a8a" };
  }
  if (status === "signal_lost" || status === "maintenance") {
    return { bg: "#fef3c7", border: "#b45309", text: "#78350f" };
  }
  return { bg: "#f1f5f9", border: "#475569", text: "#1e293b" };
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
      },
      geometry: {
        type: "Point",
        coordinates: [v.lng, v.lat],
      },
    })),
  };
}
