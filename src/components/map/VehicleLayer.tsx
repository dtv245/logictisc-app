import mapboxgl, { type GeoJSONSource, type MapLayerMouseEvent, type Map as MapboxMap } from "mapbox-gl";
import { useEffect, useRef } from "react";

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
  VehicleLayerItem,
  VehicleLayerStatus,
  VehiclePosition,
} from "@/components/map/vehicleLayer.types";
import { logger } from "@/lib/logger";
import { env } from "@/config/env";

const VEHICLE_SOURCE_ID = "vehicles";
const CLUSTER_LAYER_ID = "vehicle-clusters";
const CLUSTER_COUNT_LAYER_ID = "vehicle-cluster-count";
const HALO_LAYER_ID = "vehicle-selected-halo";
const ICON_LAYER_ID = "vehicle-icons";
const LABEL_LAYER_ID = "vehicle-labels";
const MODEL_LAYER_ID = "vehicle-models";
const MOVING_ICON_ID = "vehicle-truck-moving";
const IDLE_ICON_ID = "vehicle-truck-idle";
const UNKNOWN_ICON_ID = "vehicle-truck-unknown";
const MODEL_URI = DEFAULT_VEHICLE_MODEL_URI;
const MODEL_ZOOM = 15.5;
const ANIMATION_DURATION_MS = 1200;

export interface VehicleLayerProps {
  vehicles: VehicleLayerItem[];
  selectedId?: string;
  onSelect?: (id: string) => void;
}


function createTruckIcon(state: VehicleLayerStatus): ImageData {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas 2D is unavailable");
  }

  const primaryColor = state === "moving" ? "#059669" : state === "idle" ? "#475569" : "#2563eb";
  context.clearRect(0, 0, size, size);

  // 1. Viền ngoài màu trắng cực dày tương phản cao trên mọi nền map
  context.lineWidth = 4;
  context.strokeStyle = "#ffffff";
  context.fillStyle = "#ffffff";
  context.beginPath();
  context.moveTo(18, 4);
  context.lineTo(46, 4);
  context.lineTo(52, 14);
  context.lineTo(52, 58);
  context.lineTo(12, 58);
  context.lineTo(12, 14);
  context.closePath();
  context.fill();
  context.stroke();

  // 2. Thân xe chính (màu theo trạng thái)
  context.fillStyle = primaryColor;
  context.lineWidth = 2;
  context.strokeStyle = "#ffffff";
  context.beginPath();
  context.moveTo(20, 6);
  context.lineTo(44, 6);
  context.lineTo(48, 15);
  context.lineTo(48, 56);
  context.lineTo(16, 56);
  context.lineTo(16, 15);
  context.closePath();
  context.fill();
  context.stroke();

  // 3. Kính chắn gió cabin
  context.fillStyle = "#e0f2fe";
  context.fillRect(20, 11, 24, 15);
  context.strokeStyle = primaryColor;
  context.lineWidth = 2;
  context.strokeRect(20, 11, 24, 15);

  // 4. 4 Bánh xe đen viền rõ ràng
  context.fillStyle = "#0f172a";
  context.fillRect(8, 16, 6, 11);
  context.fillRect(50, 16, 6, 11);
  context.fillRect(8, 42, 6, 12);
  context.fillRect(50, 42, 6, 12);

  return context.getImageData(0, 0, size, size);
}

function createVehicleLayer(map: MapboxMap, vehicles: VehicleLayerItem[], selectedId?: string) {
  if (!map.hasImage(MOVING_ICON_ID)) map.addImage(MOVING_ICON_ID, createTruckIcon("moving"), { pixelRatio: 2 });
  if (!map.hasImage(IDLE_ICON_ID)) map.addImage(IDLE_ICON_ID, createTruckIcon("idle"), { pixelRatio: 2 });
  if (!map.hasImage(UNKNOWN_ICON_ID)) map.addImage(UNKNOWN_ICON_ID, createTruckIcon("unknown"), { pixelRatio: 2 });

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

  if (!map.getLayer(CLUSTER_LAYER_ID)) {
    map.addLayer({
      id: CLUSTER_LAYER_ID,
      type: "circle",
      source: VEHICLE_SOURCE_ID,
      filter: ["has", "point_count"],
      ...standardSlot,
      paint: {
        "circle-color": ["step", ["get", "point_count"], "#0ea5e9", 50, "#2563eb", 200, "#7c3aed"],
        "circle-radius": ["step", ["get", "point_count"], 18, 50, 23, 200, 29],
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 2,
      },
    });
  }

  if (!map.getLayer(CLUSTER_COUNT_LAYER_ID)) {
    try {
      map.addLayer({
        id: CLUSTER_COUNT_LAYER_ID,
        type: "symbol",
        source: VEHICLE_SOURCE_ID,
        filter: ["has", "point_count"],
        ...standardSlot,
        layout: {
          "text-field": ["get", "point_count_abbreviated"],
          "text-font": ["DIN Offc Pro Medium", "Arial Unicode MS Bold"],
          "text-size": 12,
        },
        paint: { "text-color": "#ffffff" },
      });
    } catch {
      // Font fallback or layer add failure
    }
  }

  if (!map.getLayer(HALO_LAYER_ID)) {
    map.addLayer({
      id: HALO_LAYER_ID,
      type: "circle",
      source: VEHICLE_SOURCE_ID,
      filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "selected"], true]],
      ...standardSlot,
      paint: {
        "circle-radius": [
          "interpolate",
          ["linear"],
          ["zoom"],
          3, 16,
          8, 24,
          13, 34,
          16, 44,
        ],
        "circle-color": "#3b82f6",
        "circle-opacity": 0.28,
        "circle-stroke-width": 3,
        "circle-stroke-color": "#1d4ed8",
        "circle-stroke-opacity": 0.9,
      },
    });
  }

  if (!map.getLayer(ICON_LAYER_ID)) {
    map.addLayer({
      id: ICON_LAYER_ID,
      type: "symbol",
      source: VEHICLE_SOURCE_ID,
      filter: ["!", ["has", "point_count"]],
      ...standardSlot,
      layout: {
        "icon-image": [
          "match",
          ["get", "vehicleState"],
          "moving",
          MOVING_ICON_ID,
          "idle",
          IDLE_ICON_ID,
          UNKNOWN_ICON_ID,
        ],
        "icon-rotate": ["get", "bearing"],
        "icon-rotation-alignment": "map",
        "icon-allow-overlap": true,
        "icon-size": [
          "*",
          ["interpolate", ["linear"], ["zoom"], 3, 0.48, 10, 0.78, 15.5, 1.05],
          ["case", ["get", "selected"], 1.45, 1],
        ],
      },
    });
  }

  if (!map.getLayer(LABEL_LAYER_ID)) {
    try {
      map.addLayer({
        id: LABEL_LAYER_ID,
        type: "symbol",
        source: VEHICLE_SOURCE_ID,
        filter: ["!", ["has", "point_count"]],
        ...standardSlot,
        layout: {
          "text-field": ["get", "label"],
          "text-font": ["DIN Offc Pro Medium", "Arial Unicode MS Bold"],
          "text-size": ["case", ["get", "selected"], 13, 11],
          "text-offset": [0, 1.9],
          "text-anchor": "top",
          "text-allow-overlap": ["case", ["get", "selected"], true, false],
          "text-ignore-placement": ["case", ["get", "selected"], true, false],
        },
        paint: {
          "text-color": ["case", ["get", "selected"], "#1d4ed8", "#1e293b"],
          "text-halo-color": "#ffffff",
          "text-halo-width": 3,
        },
      });
    } catch {
      // Font fallback or layer add failure
    }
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
      map.setLayerZoomRange(ICON_LAYER_ID, 0, MODEL_ZOOM);
    }
  } catch {
    // GLB is optional: Mapbox keeps rendering the 2D GeoJSON symbols.
  }
}

function escapeHtml(str: string): string {
  return str.replace(/[&<>"']/g, (m) => {
    switch (m) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      case "'": return "&#039;";
      default: return m;
    }
  });
}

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
  const vehiclesRef = useRef(vehicles);
  const selectedIdRef = useRef(selectedId);
  const onSelectRef = useRef(onSelect);
  const positionsRef = useRef(new Map<string, VehiclePosition>());
  const frameRef = useRef<number | null>(null);
  const focusMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const clickHandlersRef = useRef<{
    cluster: (event: MapLayerMouseEvent) => void;
    vehicle: (event: MapLayerMouseEvent) => void;
    clusterEnter: () => void;
    clusterLeave: () => void;
    vehicleEnter: () => void;
    vehicleLeave: () => void;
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
          const vehicleEnter = () => setCursor("pointer");
          const vehicleLeave = () => setCursor("");
          clickHandlersRef.current = {
            cluster: handleClusterClick,
            vehicle: handleVehicleClick,
            clusterEnter,
            clusterLeave,
            vehicleEnter,
            vehicleLeave,
          };
          map.on("click", CLUSTER_LAYER_ID, handleClusterClick);
          map.on("click", ICON_LAYER_ID, handleVehicleClick);
          map.on("mouseenter", CLUSTER_LAYER_ID, clusterEnter);
          map.on("mouseleave", CLUSTER_LAYER_ID, clusterLeave);
          map.on("mouseenter", ICON_LAYER_ID, vehicleEnter);
          map.on("mouseleave", ICON_LAYER_ID, vehicleLeave);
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
      if (focusMarkerRef.current) {
        try {
          focusMarkerRef.current.remove();
        } catch {
          // Ignore removal failures
        }
        focusMarkerRef.current = null;
      }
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
          map.off("click", ICON_LAYER_ID, handlers.vehicle);
          map.off("mouseenter", CLUSTER_LAYER_ID, handlers.clusterEnter);
          map.off("mouseleave", CLUSTER_LAYER_ID, handlers.clusterLeave);
          map.off("mouseenter", ICON_LAYER_ID, handlers.vehicleEnter);
          map.off("mouseleave", ICON_LAYER_ID, handlers.vehicleLeave);
        } catch {
          // Ignore listener removal failures during map teardown.
        }
      }
      [MODEL_LAYER_ID, LABEL_LAYER_ID, ICON_LAYER_ID, HALO_LAYER_ID, CLUSTER_COUNT_LAYER_ID, CLUSTER_LAYER_ID]
        .forEach((id) => safelyRemoveLayer(map, id));
      safelyRemoveSource(map, VEHICLE_SOURCE_ID);
      [MOVING_ICON_ID, IDLE_ICON_ID, UNKNOWN_ICON_ID].forEach((id) => safelyRemoveImage(map, id));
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
      if (!source || !iconLayer) {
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

    // Hiển thị marker trực quan ghim thẳng vào vị trí xe đang chọn
    try {
      const selectedVehicle = vehicles.find((v) => v.id === selectedId);
      const hasCoords = selectedVehicle && typeof selectedVehicle.lng === "number" && typeof selectedVehicle.lat === "number" && (selectedVehicle.lng !== 0 || selectedVehicle.lat !== 0);
      const mapContainer = typeof (map as unknown as { getContainer?: () => unknown }).getContainer === "function";

      if (hasCoords && mapContainer && typeof mapboxgl?.Marker === "function") {
        if (!focusMarkerRef.current) {
          const el = document.createElement("div");
          el.className = "map-vehicle-focus-marker";
          el.setAttribute("data-testid", "vehicle-focus-marker");
          el.innerHTML = `
            <div class="map-vehicle-focus-marker__radar" aria-hidden="true"></div>
            <div class="map-vehicle-focus-marker__dot" aria-hidden="true"></div>
            <div class="map-vehicle-focus-marker__callout">
              <div class="map-vehicle-focus-marker__bubble">
                <span class="map-vehicle-focus-marker__icon" aria-hidden="true">🚛</span>
                <span class="map-vehicle-focus-marker__tag">Vị trí xe</span>
                <span class="map-vehicle-focus-marker__label">${escapeHtml(selectedVehicle.label || selectedVehicle.id)}</span>
              </div>
              <div class="map-vehicle-focus-marker__pointer" aria-hidden="true"></div>
            </div>
          `;
          // Neo đúng tâm [lng, lat] tại chấm GPS (không cộng offset -22px gây lệch vị trí xe)
          const marker = new mapboxgl.Marker({
            element: el,
            anchor: "center",
          })
            .setLngLat([selectedVehicle.lng, selectedVehicle.lat])
            .addTo(map);
          focusMarkerRef.current = marker;
        } else {
          focusMarkerRef.current.setLngLat([selectedVehicle.lng, selectedVehicle.lat]);
          const labelEl = focusMarkerRef.current.getElement().querySelector(".map-vehicle-focus-marker__label");
          if (labelEl) labelEl.textContent = selectedVehicle.label || selectedVehicle.id;
        }
      } else if (focusMarkerRef.current) {
        focusMarkerRef.current.remove();
        focusMarkerRef.current = null;
      }
    } catch {
      // Bỏ qua nếu môi trường test không có đầy đủ DOM marker API
    }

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
        if (id === selectedId && focusMarkerRef.current) {
          try {
            focusMarkerRef.current.setLngLat([currentLng, currentLat]);
          } catch {
            // Ignore marker animation sync failure
          }
        }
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
