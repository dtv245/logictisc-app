import mapboxgl, { type GeoJSONSource, type MapLayerMouseEvent, type Map as MapboxMap } from "mapbox-gl";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { VEHICLE_CLUSTER_THRESHOLD } from "@/utils/tms-flow/mapbox";

import { useMap } from "@/components/map/MapContext";
import {
  isMapStyleReady,
  safelyGetLayer,
  safelyGetSource,
  safelyRemoveImage,
  safelyRemoveLayer,
  safelyRemoveSource,
} from "@/components/map/mapStyleSafety";
import { DEFAULT_VEHICLE_MODEL_URI, buildVehicleFeatureCollection } from "@/components/map/vehicleLayer.utils";
import type {
  VehicleFeatureCollection,
  VehicleIconStatus,
  VehicleLayerItem,
  VehiclePosition,
} from "@/components/map/vehicleLayer.types";
import { buildVehicleTooltipElement, type VehicleTooltipLabels } from "@/components/map/vehicleTooltip";
import { logger } from "@/lib/logger";
import { env } from "@/config/env";
import {
  detectMapTheme,
  vehicleClusterCountLayer,
  vehicleClusterLayer,
  vehicleHeadingLayer,
  vehicleIconLayer,
  vehicleLocationLayer,
} from "@/lib/mapbox/registerMapIcons";

const VEHICLE_SOURCE_ID = "vehicles";
const CLUSTER_LAYER_ID = "vehicle-clusters";
const CLUSTER_COUNT_LAYER_ID = "vehicle-cluster-count";
/** The selected vehicle is now drawn as a location puck; the id is kept so an older halo is still removed. */
const LEGACY_HALO_LAYER_ID = "vehicle-selected-halo";
const HEADING_LAYER_ID = "vehicle-heading";
/** Fleet trucks (every vehicle except the selected one), rotated by heading. */
const ICON_LAYER_ID = "vehicle-icons";
/** The selected vehicle: GPS puck at the exact coordinate plus its plate label. */
const LOCATION_LAYER_ID = "vehicle-location";
/** Plate labels now come from the location layer; the id is kept so an older layer is still removed. */
const LEGACY_LABEL_LAYER_ID = "vehicle-labels";
/** Layers a vehicle can be clicked or hovered on. */
const VEHICLE_HIT_LAYER_IDS = [ICON_LAYER_ID, LOCATION_LAYER_ID] as const;
const MODEL_LAYER_ID = "vehicle-models";
const MODEL_URI = DEFAULT_VEHICLE_MODEL_URI;
const MODEL_ZOOM = 15.5;
const ANIMATION_DURATION_MS = 1200;

export interface VehicleLayerProps {
  vehicles: VehicleLayerItem[];
  selectedId?: string;
  onSelect?: (id: string) => void;
}


/** Canvas-drawn truck images of the previous icon set; removed if an older layer left them behind. */
const LEGACY_ICON_IDS = ["vehicle-truck-moving", "vehicle-truck-idle", "vehicle-truck-unknown"];
const VEHICLE_TEXT_FONT = ["DIN Offc Pro Medium", "Arial Unicode MS Bold"];

function createVehicleLayer(map: MapboxMap, vehicles: VehicleLayerItem[], selectedId?: string) {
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

function resolveVehicleId(event: MapLayerMouseEvent): string | null {
  const feature = event.features?.[0];
  const id = feature?.properties?.id ?? feature?.id;
  return typeof id === "string" || typeof id === "number" ? String(id) : null;
}

function isMapboxStandard(map: MapboxMap): boolean {
  return map.getStyle().name?.toLowerCase().includes("standard") ?? false;
}

async function enable3dLayer(map: MapboxMap, signal: AbortSignal) {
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

const STATUS_LABEL_KEYS: Record<VehicleIconStatus, string> = {
  in_use: "tmsDispatch.map.vehicleStatus.moving",
  available: "tmsDispatch.map.vehicleStatus.idle",
  delayed: "tmsDispatch.map.vehicleStatus.delayed",
  maintenance: "tmsDispatch.map.vehicleStatus.maintenance",
  out_of_service: "tmsDispatch.map.vehicleStatus.outOfService",
  signal_lost: "tmsDispatch.map.vehicleStatus.signalLost",
  unknown: "tmsDispatch.map.vehicleStatus.unknown",
};

function getFeatureCollectionPositions(collection: VehicleFeatureCollection) {
  return new Map(
    collection.features.map((feature) => [feature.id, {
      lng: feature.geometry.coordinates[0],
      lat: feature.geometry.coordinates[1],
    }]),
  );
}

export function VehicleLayer({ vehicles, selectedId, onSelect }: VehicleLayerProps) {
  const map = useMap();
  const { t } = useTranslation();
  const tooltipLabelsRef = useRef<VehicleTooltipLabels | null>(null);
  useEffect(() => {
    tooltipLabelsRef.current = {
      status: (status) => t(STATUS_LABEL_KEYS[status] ?? STATUS_LABEL_KEYS.unknown),
      updatedAt: (time) => t("tmsDispatch.map.locationUpdatedAt", { time }),
      updatedAtUnavailable: t("tmsDispatch.map.updatedAtUnavailable"),
      staleLocation: t("tmsDispatch.map.staleLocation"),
    };
  }, [t]);
  const tooltipRef = useRef<mapboxgl.Popup | null>(null);
  const tooltipVehicleRef = useRef<string | null>(null);
  const vehiclesRef = useRef(vehicles);
  const selectedIdRef = useRef(selectedId);
  const onSelectRef = useRef(onSelect);
  const positionsRef = useRef(new Map<string, VehiclePosition>());
  const frameRef = useRef<number | null>(null);
  const clickHandlersRef = useRef<{
    cluster: (event: MapLayerMouseEvent) => void;
    vehicle: (event: MapLayerMouseEvent) => void;
    clusterEnter: () => void;
    clusterLeave: () => void;
    vehicleEnter: () => void;
    vehicleLeave: () => void;
    vehicleMove: (event: MapLayerMouseEvent) => void;
  } | null>(null);

  useEffect(() => {
    vehiclesRef.current = vehicles;
    selectedIdRef.current = selectedId;
    onSelectRef.current = onSelect;
  }, [onSelect, selectedId, vehicles]);

  useEffect(() => {
    let disposed = false;
    let install3dController: AbortController | null = null;
    let interactionsBound = false;

    const cancelAnimation = () => {
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };

    const install = () => {
      if (disposed || !map.getStyle()) return;
      cancelAnimation();
      try {
        createVehicleLayer(map, vehiclesRef.current, selectedIdRef.current);
        positionsRef.current = getFeatureCollectionPositions(
          buildVehicleFeatureCollection(vehiclesRef.current, selectedIdRef.current),
        );

        if (!interactionsBound) {
          const handleClusterClick = (event: MapLayerMouseEvent) => {
            const cluster = event.features?.[0];
            const clusterId = cluster?.properties?.cluster_id;
            const coordinates = cluster?.geometry?.type === "Point" ? cluster.geometry.coordinates : null;
            let source: GeoJSONSource | undefined;
            try {
              source = safelyGetSource<GeoJSONSource>(map, VEHICLE_SOURCE_ID);
            } catch {
              return;
            }
            if (typeof clusterId !== "number" || !coordinates || !source?.getClusterExpansionZoom) return;
            try {
              source.getClusterExpansionZoom(clusterId, (error, zoom) => {
                if (error || disposed || typeof zoom !== "number" || !isMapStyleReady(map)) return;
                try {
                  map.easeTo({ center: coordinates as [number, number], zoom: zoom + 0.25, duration: 450 });
                } catch {
                  // The selection can race with a lost WebGL context.
                }
              });
            } catch {
              // A context loss can detach the GeoJSON worker during cluster expansion.
            }
          };
          const handleVehicleClick = (event: MapLayerMouseEvent) => {
            const id = resolveVehicleId(event);
            if (id) onSelectRef.current?.(id);
          };
          const setCursor = (cursor: string) => {
            try {
              map.getCanvas().style.cursor = cursor;
            } catch {
              // Ignore pointer events while the map canvas is restoring.
            }
          };
          const clusterEnter = () => setCursor("pointer");
          const clusterLeave = () => setCursor("");
          const hideTooltip = () => {
            tooltipVehicleRef.current = null;
            try {
              tooltipRef.current?.remove();
            } catch {
              // The popup may already be detached with the map.
            }
          };
          const vehicleEnter = () => setCursor("pointer");
          const vehicleLeave = () => {
            setCursor("");
            hideTooltip();
          };
          // Status, identity and position time on hover; the legend box is gone (Phase 1).
          const vehicleMove = (event: MapLayerMouseEvent) => {
            const feature = event.features?.[0];
            const labels = tooltipLabelsRef.current;
            const coordinates = feature?.geometry?.type === "Point" ? feature.geometry.coordinates : null;
            const id = resolveVehicleId(event);
            if (!feature || !labels || !coordinates || !id || typeof mapboxgl?.Popup !== "function") return;
            if (tooltipVehicleRef.current === id && tooltipRef.current?.isOpen()) return;
            const props = feature.properties ?? {};
            try {
              tooltipRef.current ??= new mapboxgl.Popup({
                className: "map-vehicle-tooltip",
                closeButton: false,
                closeOnClick: false,
                maxWidth: "280px",
                offset: 20,
              });
              tooltipRef.current
                .setLngLat(coordinates as [number, number])
                .setDOMContent(
                  buildVehicleTooltipElement(
                    {
                      plate: String(props.plate ?? id),
                      code: typeof props.code === "string" ? props.code : null,
                      status: (props.status ?? "unknown") as VehicleIconStatus,
                      updatedAt: typeof props.updatedAt === "string" ? props.updatedAt : null,
                      stale: props.stale === true || props.stale === "true",
                    },
                    labels,
                  ),
                )
                .addTo(map);
              tooltipVehicleRef.current = id;
            } catch {
              // Hover can race with a lost WebGL context.
            }
          };
          clickHandlersRef.current = {
            cluster: handleClusterClick,
            vehicle: handleVehicleClick,
            clusterEnter,
            clusterLeave,
            vehicleEnter,
            vehicleLeave,
            vehicleMove,
          };
          map.on("click", CLUSTER_LAYER_ID, handleClusterClick);
          map.on("mouseenter", CLUSTER_LAYER_ID, clusterEnter);
          map.on("mouseleave", CLUSTER_LAYER_ID, clusterLeave);
          for (const layerId of VEHICLE_HIT_LAYER_IDS) {
            map.on("click", layerId, handleVehicleClick);
            map.on("mouseenter", layerId, vehicleEnter);
            map.on("mouseleave", layerId, vehicleLeave);
            map.on("mousemove", layerId, vehicleMove);
          }
          interactionsBound = true;
        }

        install3dController?.abort();
        install3dController = new AbortController();
        void enable3dLayer(map, install3dController.signal);
      } catch {
        logger.warn("[VehicleLayer] Vehicle symbols could not be added to the current map style.");
      }
    };

    map.on("style.load", install);
    map.on("load", install);
    if (map.getStyle()) install();

    return () => {
      disposed = true;
      install3dController?.abort();
      cancelAnimation();
      try {
        tooltipRef.current?.remove();
      } catch {
        // Ignore popup removal failures during teardown.
      }
      tooltipRef.current = null;
      tooltipVehicleRef.current = null;
      try {
        map.off("style.load", install);
        map.off("load", install);
      } catch {
        // The map may already be disposing after a WebGL context loss.
      }
      const handlers = clickHandlersRef.current;
      if (handlers) {
        try {
          map.off("click", CLUSTER_LAYER_ID, handlers.cluster);
          map.off("mouseenter", CLUSTER_LAYER_ID, handlers.clusterEnter);
          map.off("mouseleave", CLUSTER_LAYER_ID, handlers.clusterLeave);
          for (const layerId of VEHICLE_HIT_LAYER_IDS) {
            map.off("click", layerId, handlers.vehicle);
            map.off("mouseenter", layerId, handlers.vehicleEnter);
            map.off("mouseleave", layerId, handlers.vehicleLeave);
            map.off("mousemove", layerId, handlers.vehicleMove);
          }
        } catch {
          // Ignore listener removal failures during map teardown.
        }
      }
      [
        MODEL_LAYER_ID,
        LEGACY_LABEL_LAYER_ID,
        HEADING_LAYER_ID,
        LOCATION_LAYER_ID,
        ICON_LAYER_ID,
        LEGACY_HALO_LAYER_ID,
        CLUSTER_COUNT_LAYER_ID,
        CLUSTER_LAYER_ID,
      ].forEach((id) => safelyRemoveLayer(map, id));
      safelyRemoveSource(map, VEHICLE_SOURCE_ID);
      // The shared ceta-* icons belong to installMapIcons and stay; only legacy images go.
      LEGACY_ICON_IDS.forEach((id) => safelyRemoveImage(map, id));
      positionsRef.current.clear();
      clickHandlersRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    if (!map.getStyle()) return;
    let source: GeoJSONSource | undefined;
    try {
      source = safelyGetSource<GeoJSONSource>(map, VEHICLE_SOURCE_ID);
      const iconLayer = safelyGetLayer(map, ICON_LAYER_ID);
      const locationLayer = safelyGetLayer(map, LOCATION_LAYER_ID);
      if (!source || !iconLayer || !locationLayer) {
        createVehicleLayer(map, vehicles, selectedId);
        positionsRef.current = getFeatureCollectionPositions(
          buildVehicleFeatureCollection(vehicles, selectedId),
        );
        source = safelyGetSource<GeoJSONSource>(map, VEHICLE_SOURCE_ID);
      }
    } catch {
      return;
    }
    if (!source) return;

    if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    const targetCollection = buildVehicleFeatureCollection(vehicles, selectedId);
    const targetPositions = getFeatureCollectionPositions(targetCollection);
    const startPositions = new Map(positionsRef.current);
    const hasMovement = [...targetPositions].some(([id, target]) => {
      const start = startPositions.get(id);
      return start && (start.lng !== target.lng || start.lat !== target.lat);
    });

    if (!hasMovement) {
      try {
        source.setData(targetCollection as never);
        positionsRef.current = targetPositions;
      } catch {
        // The next style.load installs the latest feature collection.
      }
      return;
    }

    const startAt = performance.now();
    const animate = (now: number) => {
      const progress = Math.min(1, (now - startAt) / ANIMATION_DURATION_MS);
      const easedProgress = 1 - (1 - progress) ** 3;
      const interpolated = new Map<string, VehiclePosition>();
      targetPositions.forEach((target, id) => {
        const start = startPositions.get(id) ?? target;
        const currentLng = start.lng + (target.lng - start.lng) * easedProgress;
        const currentLat = start.lat + (target.lat - start.lat) * easedProgress;
        interpolated.set(id, {
          lng: currentLng,
          lat: currentLat,
        });
      });
      try {
        if (!isMapStyleReady(map)) {
          frameRef.current = null;
          return;
        }
        source.setData(buildVehicleFeatureCollection(vehicles, selectedId, interpolated) as never);
        positionsRef.current = interpolated;
      } catch {
        frameRef.current = null;
        return;
      }
      if (progress < 1) {
        frameRef.current = window.requestAnimationFrame(animate);
      } else {
        frameRef.current = null;
        positionsRef.current = targetPositions;
      }
    };
    frameRef.current = window.requestAnimationFrame(animate);

    return () => {
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
  }, [map, selectedId, vehicles]);

  return null;
}
