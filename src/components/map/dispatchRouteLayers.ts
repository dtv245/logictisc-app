/** Nguồn và lớp Mapbox vẽ tuyến đường cùng hai điểm lấy/giao của lô đang mở. */
import type { GeoJSONSource, Map as MapboxMap } from "mapbox-gl";

import { safelyRemoveImage } from "@/components/map/mapStyleSafety";
import { MAP_ICON_ANCHOR, MAP_ICON_PALETTE, MAP_ROUTE_COLOR } from "@/lib/mapbox/mapIcons";
import { detectMapTheme, mapIconImageId } from "@/lib/mapbox/registerMapIcons";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import type { DispatchLoadStopSource } from "@/utils/tms-flow/mapboxLoadStops";
import { anchorRouteToStops } from "@/utils/tms-flow/mapbox";
import { extractLoadStopInfo } from "@/utils/tms-flow/mapboxLoadStops";

/**
 * Different screens can share one Mapbox instance (see MapShell), so each
 * caller gets its own layer ids. Dispatch keeps the historical "dispatch"
 * prefix; the trip board uses "trip" and cannot remove dispatch layers when
 * the two screens swap.
 */
export const layerIds = (prefix: string) => ({
  routeSource: `${prefix}-route`,
  stopsSource: `${prefix}-stops`,
  routeCasingLayer: `${prefix}-route-casing`,
  routeLayer: `${prefix}-route-line`,
  stopDotsLayer: `${prefix}-stop-dots`,
  stopsLayer: `${prefix}-stop-pins`,
  /** Canvas pins of the previous icon set; removed if an older layer left them behind. */
  legacyPickupImage: `${prefix}-stop-pickup`,
  legacyDeliveryImage: `${prefix}-stop-delivery`,
});

export type DispatchLayerIds = ReturnType<typeof layerIds>;

interface PointCollection {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    geometry: { type: "Point"; coordinates: [number, number] };
    properties: { badge: "A" | "B"; done: boolean };
  }>;
}

/** Feature id of the (single) route line, for its "highlighted" feature state. */
export const ROUTE_FEATURE_ID = 1;

interface LineCollection {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    id: number;
    geometry: { type: "LineString"; coordinates: MapboxLngLat[] };
    properties: Record<string, never>;
  }>;
}

const ROUTE_HIGHLIGHTED = ["boolean", ["feature-state", "highlighted"], false] as const;

export function buildStopCollection(load?: DispatchLoadStopSource | null): PointCollection {
  const stopInfo = extractLoadStopInfo(load);
  if (!stopInfo) return { type: "FeatureCollection", features: [] };
  const features: PointCollection["features"] = [];
  if (stopInfo.pickup.hasValidCoordinates && stopInfo.pickup.lng != null && stopInfo.pickup.lat != null) {
    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: [stopInfo.pickup.lng, stopInfo.pickup.lat] },
      properties: { badge: "A", done: stopInfo.pickup.done === true },
    });
  }
  if (stopInfo.delivery.hasValidCoordinates && stopInfo.delivery.lng != null && stopInfo.delivery.lat != null) {
    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: [stopInfo.delivery.lng, stopInfo.delivery.lat] },
      properties: { badge: "B", done: stopInfo.delivery.done === true },
    });
  }
  return { type: "FeatureCollection", features };
}

export function buildRouteCollection(
  coordinates: readonly MapboxLngLat[],
  load?: DispatchLoadStopSource | null,
  anchorOriginToPickup = true,
): LineCollection {
  const stopInfo = extractLoadStopInfo(load);
  const anchored = anchorRouteToStops(
    coordinates,
    anchorOriginToPickup ? stopInfo?.pickup : undefined,
    stopInfo?.delivery,
  );
  return {
    type: "FeatureCollection",
    features: anchored.length >= 2
      ? [{
          type: "Feature",
          id: ROUTE_FEATURE_ID,
          geometry: { type: "LineString", coordinates: anchored },
          properties: {},
        }]
      : [],
  };
}

export function addDispatchLayers(
  map: MapboxMap,
  prefix: string,
  load?: DispatchLoadStopSource | null,
  coordinates: readonly MapboxLngLat[] = [],
  isFallback = false,
  anchorOriginToPickup = true,
) {
  const ids = layerIds(prefix);
  [ids.legacyPickupImage, ids.legacyDeliveryImage].forEach((id) => safelyRemoveImage(map, id));
  // Pin images (ceta-stop-*) are loaded per theme by installMapIcons; dot colours follow the same theme.
  const theme = detectMapTheme(map);

  if (!map.getSource(ids.routeSource)) {
    map.addSource(ids.routeSource, {
      type: "geojson",
      data: buildRouteCollection(coordinates, load, anchorOriginToPickup) as never,
    });
  }
  if (!map.getSource(ids.stopsSource)) {
    map.addSource(ids.stopsSource, { type: "geojson", data: buildStopCollection(load) as never });
  }

  const standardStyle = map.getStyle().name?.toLowerCase().includes("standard") ?? false;
  const slot = standardStyle ? { slot: "top" as const } : {};
  if (!map.getLayer(ids.routeCasingLayer)) {
    map.addLayer({
      id: ids.routeCasingLayer,
      type: "line",
      source: ids.routeSource,
      ...slot,
      layout: {
        "line-cap": "round",
        "line-join": "round",
      },
      paint: {
        "line-color": "#ffffff",
        // A clicked route is drawn wider (feature state "highlighted").
        "line-width": ["interpolate", ["linear"], ["zoom"], 4, ["case", ROUTE_HIGHLIGHTED, 10, 7], 12, ["case", ROUTE_HIGHLIGHTED, 14, 10]],
        "line-opacity": isFallback ? 0 : 0.95,
      },
    });
  }
  if (!map.getLayer(ids.routeLayer)) {
    map.addLayer({
      id: ids.routeLayer,
      type: "line",
      source: ids.routeSource,
      ...slot,
      layout: {
        "line-cap": "round",
        "line-join": "round",
      },
      paint: {
        "line-color": MAP_ROUTE_COLOR,
        "line-width": ["interpolate", ["linear"], ["zoom"], 4, ["case", ROUTE_HIGHLIGHTED, 6, 4], 12, ["case", ROUTE_HIGHLIGHTED, 9, 6]],
        "line-opacity": 0.96,
        "line-dasharray": isFallback ? [2, 1.5] : [1, 0],
      },
    });
  }
  // Chấm tâm tọa độ chính xác ngay tại [lng, lat], dưới mũi ghim A / B
  if (!map.getLayer(ids.stopDotsLayer)) {
    map.addLayer({
      id: ids.stopDotsLayer,
      type: "circle",
      source: ids.stopsSource,
      ...slot,
      paint: {
        "circle-radius": 5,
        "circle-color": "#ffffff",
        "circle-stroke-width": 2.5,
        "circle-stroke-color": [
          "match",
          ["get", "badge"],
          "A",
          MAP_ICON_PALETTE.pickup[theme],
          MAP_ICON_PALETTE.delivery[theme],
        ],
      },
    });
  }
  if (!map.getLayer(ids.stopsLayer)) {
    map.addLayer({
      id: ids.stopsLayer,
      type: "symbol",
      source: ids.stopsSource,
      ...slot,
      layout: {
        // A done stop shows the check-mark pin instead of its letter.
        "icon-image": [
          "match",
          ["get", "badge"],
          "A",
          ["case", ["boolean", ["get", "done"], false], mapIconImageId("stop-pickup-done"), mapIconImageId("stop-pickup")],
          ["case", ["boolean", ["get", "done"], false], mapIconImageId("stop-delivery-done"), mapIconImageId("stop-delivery")],
        ],
        // The pin's tip is the bottom edge of the image, so it touches [lng, lat] at every zoom.
        "icon-anchor": MAP_ICON_ANCHOR.pin,
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
      },
    });
  }

  (map.getSource(ids.routeSource) as GeoJSONSource).setData(buildRouteCollection(coordinates, load) as never);
  (map.getSource(ids.stopsSource) as GeoJSONSource).setData(buildStopCollection(load) as never);
}
