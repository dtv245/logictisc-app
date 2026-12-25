/** Mã nguồn, mã lớp và cấu hình Mapbox của lớp xe. */
import type { GeoJSONSource, MapLayerMouseEvent, Map as MapboxMap } from "mapbox-gl";

import { VEHICLE_CLUSTER_THRESHOLD } from "@/utils/tms-flow/mapbox";
import {
  isMapStyleReady,
  safelyRemoveImage,
  safelyRemoveLayer,
} from "@/components/map/mapStyleSafety";
import { DEFAULT_VEHICLE_MODEL_URI, buildVehicleFeatureCollection } from "@/components/map/vehicleLayer.utils";
import type {
  VehicleFeatureCollection,
  VehicleLayerItem,
} from "@/components/map/vehicleLayer.types";
import { env } from "@/config/env";
import {
  detectMapTheme,
  vehicleClusterCountLayer,
  vehicleClusterLayer,
  vehicleHeadingLayer,
  vehicleIconLayer,
  vehicleLocationLayer,
} from "@/lib/mapbox/registerMapIcons";

export const VEHICLE_SOURCE_ID = "vehicles";
export const CLUSTER_LAYER_ID = "vehicle-clusters";
export const CLUSTER_COUNT_LAYER_ID = "vehicle-cluster-count";

/** The selected vehicle is now drawn as a location puck; the id is kept so an older halo is still removed. */
export const LEGACY_HALO_LAYER_ID = "vehicle-selected-halo";

export const HEADING_LAYER_ID = "vehicle-heading";

/** Fleet trucks (every vehicle except the selected one), rotated by heading. */
export const ICON_LAYER_ID = "vehicle-icons";

/** The selected vehicle: GPS puck at the exact coordinate plus its plate label. */
export const LOCATION_LAYER_ID = "vehicle-location";

/** Plate labels now come from the location layer; the id is kept so an older layer is still removed. */
export const LEGACY_LABEL_LAYER_ID = "vehicle-labels";

/** Layers a vehicle can be clicked or hovered on. */
export const VEHICLE_HIT_LAYER_IDS = [ICON_LAYER_ID, LOCATION_LAYER_ID] as const;

export const MODEL_LAYER_ID = "vehicle-models";
const MODEL_URI = DEFAULT_VEHICLE_MODEL_URI;
const MODEL_ZOOM = 15.5;

/** Canvas-drawn truck images of the previous icon set; removed if an older layer left them behind. */
export const LEGACY_ICON_IDS = ["vehicle-truck-moving", "vehicle-truck-idle", "vehicle-truck-unknown"];

const VEHICLE_TEXT_FONT = ["DIN Offc Pro Medium", "Arial Unicode MS Bold"];

export function createVehicleLayer(map: MapboxMap, vehicles: VehicleLayerItem[], selectedId?: string) {
  LEGACY_ICON_IDS.forEach((id) => safelyRemoveImage(map, id));

  if (!map.getSource(VEHICLE_SOURCE_ID)) {
    map.addSource(VEHICLE_SOURCE_ID, {
      type: "geojson",
      data: buildVehicleFeatureCollection(vehicles, selectedId) as never,
      cluster: true,
      clusterRadius: 50,
      clusterMaxZoom: 13,
      clusterMinPoints: VEHICLE_CLUSTER_THRESHOLD,
      promoteId: "id",
    });
  }

  const standardStyle = map.getStyle().name?.toLowerCase().includes("standard") ?? false;
  const standardSlot = standardStyle ? { slot: "top" as const } : {};
  // Icon images are loaded per theme by installMapIcons; paint colours follow the same theme.
  const theme = detectMapTheme(map);

  if (!map.getLayer(CLUSTER_LAYER_ID)) {
    map.addLayer({ ...vehicleClusterLayer(CLUSTER_LAYER_ID, VEHICLE_SOURCE_ID, theme), ...standardSlot });
  }

  if (!map.getLayer(CLUSTER_COUNT_LAYER_ID)) {
    try {
      const countLayer = vehicleClusterCountLayer(CLUSTER_COUNT_LAYER_ID, VEHICLE_SOURCE_ID);
      map.addLayer({
        ...countLayer,
        ...standardSlot,
        layout: { ...countLayer.layout, "text-font": VEHICLE_TEXT_FONT },
      });
    } catch {
      // Font fallback or layer add failure
    }
  }

  safelyRemoveLayer(map, LEGACY_HALO_LAYER_ID);

  // Draw order: fleet trucks, then the selected vehicle's puck, then its heading arrow on top.
  if (!map.getLayer(ICON_LAYER_ID)) {
    map.addLayer({ ...vehicleIconLayer(ICON_LAYER_ID, VEHICLE_SOURCE_ID), ...standardSlot });
  }

  if (!map.getLayer(LOCATION_LAYER_ID)) {
    try {
      const locationLayer = vehicleLocationLayer(LOCATION_LAYER_ID, VEHICLE_SOURCE_ID, theme);
      map.addLayer({
        ...locationLayer,
        ...standardSlot,
        layout: { ...locationLayer.layout, "text-font": VEHICLE_TEXT_FONT },
      });
    } catch {
      // Font fallback or layer add failure
    }
  }

  if (!map.getLayer(HEADING_LAYER_ID)) {
    map.addLayer({ ...vehicleHeadingLayer(HEADING_LAYER_ID, VEHICLE_SOURCE_ID, theme), ...standardSlot });
  }

  const source = map.getSource(VEHICLE_SOURCE_ID) as GeoJSONSource | undefined;
  source?.setData(buildVehicleFeatureCollection(vehicles, selectedId) as never);
}

export function resolveVehicleId(event: MapLayerMouseEvent): string | null {
  const feature = event.features?.[0];
  const id = feature?.properties?.id ?? feature?.id;
  return typeof id === "string" || typeof id === "number" ? String(id) : null;
}

function isMapboxStandard(map: MapboxMap): boolean {
  return map.getStyle().name?.toLowerCase().includes("standard") ?? false;
}

export async function enable3dLayer(map: MapboxMap, signal: AbortSignal) {
  if (!env.vehicle3d) return;

  try {
    if (signal.aborted || !isMapStyleReady(map) || !map.getSource(VEHICLE_SOURCE_ID)) return;
    const response = await fetch(MODEL_URI, { method: "HEAD", signal });
    if (!response.ok || signal.aborted || !isMapStyleReady(map) || !map.getSource(VEHICLE_SOURCE_ID)) return;
    if (!map.getLayer(MODEL_LAYER_ID)) {
      map.addLayer({
        id: MODEL_LAYER_ID,
        type: "model",
        source: VEHICLE_SOURCE_ID,
        minzoom: MODEL_ZOOM,
        filter: ["!", ["has", "point_count"]],
        ...(isMapboxStandard(map) ? { slot: "top" } : {}),
        layout: { "model-id": ["get", "modelUri"] },
        paint: {
          "model-rotation": ["get", "modelRotation"],
        "model-scale": [1, 1, 1],
          "model-type": "location-indicator",
        },
      });
      // The 3D model replaces the fleet trucks up close; the selected vehicle keeps its GPS puck.
      map.setLayerZoomRange(ICON_LAYER_ID, 0, MODEL_ZOOM);
    }
  } catch {
    // GLB is optional: Mapbox keeps rendering the 2D GeoJSON symbols.
  }
}

export function getFeatureCollectionPositions(collection: VehicleFeatureCollection) {
  return new Map(
    collection.features.map((feature) => [feature.id, {
      lng: feature.geometry.coordinates[0],
      lat: feature.geometry.coordinates[1],
    }]),
  );
}
