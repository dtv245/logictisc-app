/**
 * SPLIT-02: layer ids and base-style tweaks of the dispatch map (Mapbox GL).
 * Moved unchanged from components/tms-flow/MapboxDispatchMapCanvas.tsx.
 */
import type { Map as MapboxMap } from "mapbox-gl";

export const ROUTE_SOURCE_ID = "dispatch-route-source";
export const ROUTE_CASING_LAYER_ID = "dispatch-route-casing";
export const ROUTE_LINE_LAYER_ID = "dispatch-route-line";
export const ROUTE_DASHED_LAYER_ID = "dispatch-route-dashed";

export const VEHICLES_CLUSTER_SOURCE_ID = "dispatch-vehicles-cluster-source";
export const VEHICLES_CLUSTER_CIRCLE_LAYER_ID = "dispatch-vehicles-cluster-circle";
export const VEHICLES_CLUSTER_COUNT_LAYER_ID = "dispatch-vehicles-cluster-count";
export const VEHICLES_UNCLUSTERED_LAYER_ID = "dispatch-vehicles-unclustered-point";

export const DEFAULT_VIETNAM_CENTER: [number, number] = [106.660172, 10.762622];

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function customizeMapboxStyleLayers(map: MapboxMap, primaryColor: string): void {
  const style = map.getStyle?.();
  const layers = style?.layers ?? [];

  for (const layer of layers) {
    const id = layer.id.toLowerCase();
    if (id.includes("poi-label") || id.includes("transit-label") || id.includes("building-extrusion")) {
      try {
        map.setLayoutProperty(layer.id, "visibility", "none");
      } catch {
        // Ignore non-toggleable layer
      }
      continue;
    }

    if (layer.type === "symbol" && (id.includes("label") || id.includes("place") || id.includes("road"))) {
      try {
        map.setLayoutProperty(layer.id, "text-field", [
          "coalesce",
          ["get", "name_vi"],
          ["get", "name"],
        ]);
      } catch {
        // Ignore if style expression is not supported on this symbol layer
      }
    }
  }

  if (!map.getSource(ROUTE_SOURCE_ID)) {
    map.addSource(ROUTE_SOURCE_ID, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
  }

  if (!map.getLayer(ROUTE_CASING_LAYER_ID)) {
    map.addLayer({
      id: ROUTE_CASING_LAYER_ID,
      type: "line",
      source: ROUTE_SOURCE_ID,
      filter: ["==", ["get", "mode"], "driving"],
      layout: {
        "line-cap": "round",
        "line-join": "round",
      },
      paint: {
        "line-color": "#ffffff",
        "line-width": 9,
        "line-opacity": 0.95,
      },
    });
  }

  if (!map.getLayer(ROUTE_LINE_LAYER_ID)) {
    map.addLayer({
      id: ROUTE_LINE_LAYER_ID,
      type: "line",
      source: ROUTE_SOURCE_ID,
      filter: ["==", ["get", "mode"], "driving"],
      layout: {
        "line-cap": "round",
        "line-join": "round",
      },
      paint: {
        "line-color": primaryColor || "#1a73e8",
        "line-width": 5,
        "line-opacity": 0.96,
      },
    });
  }

  if (!map.getLayer(ROUTE_DASHED_LAYER_ID)) {
    map.addLayer({
      id: ROUTE_DASHED_LAYER_ID,
      type: "line",
      source: ROUTE_SOURCE_ID,
      filter: ["==", ["get", "mode"], "dashed"],
      layout: {
        "line-cap": "round",
        "line-join": "round",
      },
      paint: {
        "line-color": primaryColor,
        "line-width": 4,
        "line-dasharray": [2, 2],
        "line-opacity": 0.88,
      },
    });
  }

  if (!map.getSource(VEHICLES_CLUSTER_SOURCE_ID)) {
    map.addSource(VEHICLES_CLUSTER_SOURCE_ID, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
      cluster: true,
      clusterMaxZoom: 13,
      clusterRadius: 42,
    });
  }

  if (!map.getLayer(VEHICLES_CLUSTER_CIRCLE_LAYER_ID)) {
    map.addLayer({
      id: VEHICLES_CLUSTER_CIRCLE_LAYER_ID,
      type: "circle",
      source: VEHICLES_CLUSTER_SOURCE_ID,
      filter: ["has", "point_count"],
      paint: {
        "circle-color": "#1e40af",
        "circle-radius": ["step", ["get", "point_count"], 18, 10, 22, 30, 26],
        "circle-stroke-width": 2,
        "circle-stroke-color": "#ffffff",
      },
    });
  }

  if (!map.getLayer(VEHICLES_CLUSTER_COUNT_LAYER_ID)) {
    map.addLayer({
      id: VEHICLES_CLUSTER_COUNT_LAYER_ID,
      type: "symbol",
      source: VEHICLES_CLUSTER_SOURCE_ID,
      filter: ["has", "point_count"],
      layout: {
        "text-field": ["get", "point_count_abbreviated"],
        "text-size": 12,
      },
      paint: {
        "text-color": "#ffffff",
      },
    });
  }

  if (!map.getLayer(VEHICLES_UNCLUSTERED_LAYER_ID)) {
    map.addLayer({
      id: VEHICLES_UNCLUSTERED_LAYER_ID,
      type: "circle",
      source: VEHICLES_CLUSTER_SOURCE_ID,
      filter: ["!", ["has", "point_count"]],
      paint: {
        "circle-color": [
          "match",
          ["get", "displayStatus"],
          "available",
          "#15803d",
          "in_use",
          "#1d4ed8",
          "maintenance",
          "#b45309",
          "signal_lost",
          "#b45309",
          "out_of_service",
          "#475569",
          "#475569",
        ],
        "circle-radius": 7,
        "circle-stroke-width": 2,
        "circle-stroke-color": "#ffffff",
      },
    });
  }
}
