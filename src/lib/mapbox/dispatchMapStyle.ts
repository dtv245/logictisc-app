/**
 * SPLIT-02: layer ids and base-style tweaks of the dispatch map (Mapbox GL).
 * Moved unchanged from components/tms-flow/MapboxDispatchMapCanvas.tsx.
 */
import type { Map as MapboxMap } from "mapbox-gl";

import { MAP_ICON_HALO, MAP_ROUTE_COLOR, MAP_VEHICLE_COLOR } from "@/lib/mapbox/mapIcons";
import { detectMapTheme, vehicleHeadingLayer, vehicleIconLayer } from "@/lib/mapbox/registerMapIcons";

export const ROUTE_SOURCE_ID = "dispatch-route-source";
export const ROUTE_CASING_LAYER_ID = "dispatch-route-casing";
export const ROUTE_LINE_LAYER_ID = "dispatch-route-line";
export const ROUTE_DASHED_LAYER_ID = "dispatch-route-dashed";

export const VEHICLES_CLUSTER_SOURCE_ID = "dispatch-vehicles-cluster-source";
export const VEHICLES_CLUSTER_CIRCLE_LAYER_ID = "dispatch-vehicles-cluster-circle";
export const VEHICLES_CLUSTER_COUNT_LAYER_ID = "dispatch-vehicles-cluster-count";
export const VEHICLES_HEADING_LAYER_ID = "dispatch-vehicles-heading";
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
  // Runs on every style.load, so a light ↔ dark switch rebuilds these layers in the new theme.
  const theme = detectMapTheme(map);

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
        "line-color": MAP_ICON_HALO[theme],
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
        "line-color": primaryColor || MAP_ROUTE_COLOR,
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
        "circle-color": MAP_VEHICLE_COLOR,
        "circle-radius": ["step", ["get", "point_count"], 18, 10, 22, 30, 26],
        "circle-stroke-width": 2,
        "circle-stroke-color": MAP_ICON_HALO[theme],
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

  // Vehicles outside a cluster come from the shared icon set (ceta-vehicle-<status>), with an arrow
  // for the heading. The selected/assigned vehicle is a DOM marker (dispatchMapMarkers), never here.
  if (!map.getLayer(VEHICLES_HEADING_LAYER_ID)) {
    map.addLayer(vehicleHeadingLayer(VEHICLES_HEADING_LAYER_ID, VEHICLES_CLUSTER_SOURCE_ID));
  }
  if (!map.getLayer(VEHICLES_UNCLUSTERED_LAYER_ID)) {
    map.addLayer(vehicleIconLayer(VEHICLES_UNCLUSTERED_LAYER_ID, VEHICLES_CLUSTER_SOURCE_ID));
  }
}
