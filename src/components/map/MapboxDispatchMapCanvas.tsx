import React, { useCallback, useEffect, useMemo, useRef, } from "react";
import mapboxgl from "mapbox-gl";

import type {
  DispatchMapStopInfo,
  DispatchMapWaypoint,
  DispatchMapVehiclePoint,
  DispatchMapVehicleStatus,
  MapboxLngLat,
} from "@/types/tms-flow/mapbox.types";
import {
  buildVehiclesFeatureCollection,
  statusColors,
  statusSymbol,
} from "@/utils/tms-flow/dispatchMapFeatures";
import { VEHICLE_CLUSTER_THRESHOLD } from "@/utils/tms-flow/mapbox";
import { computeDispatchMapBounds } from "@/utils/tms-flow/mapboxLoadStops";
import { formatVehicleUpdatedTimeLabel } from "@/utils/tms-flow/mapboxFormat";
import { logger } from "@/lib/logger";
import { useDispatchMapInstance } from "@/hooks/tms-flow/useDispatchMapInstance";
import {
  VEHICLES_CLUSTER_SOURCE_ID,
  prefersReducedMotion,
} from "@/lib/mapbox/dispatchMapStyle";
import { MAP_ROUTE_COLOR } from "@/lib/mapbox/mapIcons";
import {
  buildVehiclePopupHtml,
  createVehicleMarkerElement,
  renderVehicleMarkerElement,
} from "@/lib/mapbox/dispatchMapMarkers";
import { detectMapTheme } from "@/lib/mapbox/registerMapIcons";
import { useDispatchStopMarkers } from "@/components/map/useDispatchStopMarkers";
import { useVehicleClusterEvents } from "@/components/map/useVehicleClusterEvents";
import { MapZoomControls } from "@/components/map/MapZoomControls";
import "mapbox-gl/dist/mapbox-gl.css";

export interface MapboxDispatchMapCanvasProps {
  accessToken: string;
  /** Cao đúng bằng khung chứa, dùng cho bản đồ nhỏ. */
  compact?: boolean;
  overviewMode?: boolean;
  focusedVehicleId?: string;
  isDarkTheme?: boolean;
  primaryColor?: string;
  selectedLoadId?: string | null;
  pickup?: DispatchMapStopInfo | null;
  delivery?: DispatchMapStopInfo | null;
  /** Điểm dừng khác của chuyến (đánh số); không có thì chỉ vẽ A/B như trước. */
  waypoints?: DispatchMapWaypoint[];
  routeCoordinates?: MapboxLngLat[];
  isFallbackStraightLine?: boolean;
  routeBadgeText?: string | null;
  vehicles?: DispatchMapVehiclePoint[];
  recenterLabel: string;
  zoomInLabel: string;
  zoomOutLabel: string;
  pickupTitle: string;
  deliveryTitle: string;
  licensePlateLabel: string;
  driverLabel: string;
  noDriverLabel: string;
  statusLabel: string;
  assignedVehicleBadgeLabel: string;
  statusTextMap: Record<DispatchMapVehicleStatus, string>;
  formatUpdatedAtText: (timeStr: string | null) => string;
  onMapUnavailable?: (reason: string) => void;
}

const EMPTY_WAYPOINTS: DispatchMapWaypoint[] = [];

export const MapboxDispatchMapCanvas: React.FC<MapboxDispatchMapCanvasProps> = ({
  accessToken,
  compact = false,
  overviewMode = false,
  focusedVehicleId,
  isDarkTheme = false,
  primaryColor = MAP_ROUTE_COLOR,
  selectedLoadId,
  pickup,
  delivery,
  waypoints = EMPTY_WAYPOINTS,
  routeCoordinates = [],
  isFallbackStraightLine = false,
  routeBadgeText,
  vehicles = [],
  recenterLabel,
  zoomInLabel,
  zoomOutLabel,
  pickupTitle,
  deliveryTitle,
  licensePlateLabel,
  driverLabel,
  noDriverLabel,
  statusLabel,
  assignedVehicleBadgeLabel,
  statusTextMap,
  formatUpdatedAtText,
  onMapUnavailable,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stopMarkersRef = useRef<mapboxgl.Marker[]>([]);
  const midpointMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const vehicleMarkersRef = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const lastFittedKeyRef = useRef<string>("");

  const styleUrl = isDarkTheme
    ? "mapbox://styles/mapbox/dark-v11"
    : "mapbox://styles/mapbox/light-v11";

  const { mapRef, mapReady, styleVersion } = useDispatchMapInstance({
    containerRef,
    accessToken,
    overviewMode,
    styleUrl,
    primaryColor,
    onMapUnavailable,
    onDispose: () => {
      for (const marker of stopMarkersRef.current) {
        marker.remove();
      }
      stopMarkersRef.current = [];
      midpointMarkerRef.current?.remove();
      midpointMarkerRef.current = null;
      for (const marker of vehicleMarkersRef.current.values()) {
        marker.remove();
      }
      vehicleMarkersRef.current.clear();
    },
  });

  const assignedVehicle = useMemo(
    () => vehicles.find((v) => v.isAssignedToSelectedLoad) ?? null,
    [vehicles],
  );

  const boundsBox = useMemo(
    () =>
      computeDispatchMapBounds({
        pickup:
          pickup && pickup.hasValidCoordinates && pickup.lat !== null && pickup.lng !== null
            ? { lat: pickup.lat, lng: pickup.lng }
            : null,
        delivery:
          delivery && delivery.hasValidCoordinates && delivery.lat !== null && delivery.lng !== null
            ? { lat: delivery.lat, lng: delivery.lng }
            : null,
        routeCoordinates: waypoints.length
          ? [...routeCoordinates, ...waypoints.map((waypoint): MapboxLngLat => [waypoint.lng, waypoint.lat])]
          : routeCoordinates,
        assignedVehicle: assignedVehicle ? { lat: assignedVehicle.lat, lng: assignedVehicle.lng } : null,
        fallbackVehicles: vehicles.map((v) => ({ lat: v.lat, lng: v.lng })),
      }),
    [assignedVehicle, delivery, pickup, routeCoordinates, vehicles, waypoints],
  );

  const fitMapToCurrentBounds = useCallback(
    (force = false) => {
      const map = mapRef.current;
      if (!map || !boundsBox) {
        return;
      }
      const fitKey = `${selectedLoadId ?? "none"}:${boundsBox.west.toFixed(4)},${boundsBox.south.toFixed(4)},${boundsBox.east.toFixed(4)},${boundsBox.north.toFixed(4)}`;
      if (!force && lastFittedKeyRef.current === fitKey) {
        return;
      }
      lastFittedKeyRef.current = fitKey;

      const reduced = prefersReducedMotion();
      try {
        map.fitBounds(
          [
            [boundsBox.west, boundsBox.south],
            [boundsBox.east, boundsBox.north],
          ],
          {
            padding: compact
              ? { top: 48, right: 40, bottom: 28, left: 40 }
              : { top: 72, right: 56, bottom: 88, left: 56 },
            maxZoom: 14,
            pitch: 0,
            bearing: 0,
            duration: reduced ? 0 : 450,
             animate: !reduced,
          },
        );
      } catch {
        logger.warn("[MapboxDispatchMapCanvas] Could not fit the map to the selected load bounds.");
      }
    },
    [boundsBox, compact, mapRef, selectedLoadId],
  );

  useDispatchStopMarkers({
    delivery,
    deliveryTitle,
    fitMapToCurrentBounds,
    isFallbackStraightLine,
    mapReady,
    mapRef,
    midpointMarkerRef,
    pickup,
    pickupTitle,
    routeBadgeText,
    routeCoordinates,
    stopMarkersRef,
    styleVersion,
    waypoints,
  });

  // Update vehicles (clustered GeoJSON source for large fleets + rich markers for focused/assigned vehicles)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) {
      return;
    }

    const useClusterLayerForBackground = vehicles.length > VEHICLE_CLUSTER_THRESHOLD;
    const backgroundVehicles = useClusterLayerForBackground
      ? vehicles.filter((v) => !v.isAssignedToSelectedLoad && v.id !== focusedVehicleId)
      : [];
    const domMarkerVehicles = useClusterLayerForBackground
      ? vehicles.filter((v) => v.isAssignedToSelectedLoad || v.id === focusedVehicleId)
      : vehicles;

    const clusterSource = map.getSource(VEHICLES_CLUSTER_SOURCE_ID) as
      | mapboxgl.GeoJSONSource
      | undefined;
    if (clusterSource && typeof clusterSource.setData === "function") {
      clusterSource.setData(buildVehiclesFeatureCollection(backgroundVehicles));
    }

    const theme = detectMapTheme(map);
    const activeIds = new Set(domMarkerVehicles.map((v) => v.id));
    for (const [id, marker] of vehicleMarkersRef.current.entries()) {
      if (!activeIds.has(id)) {
        marker.remove();
        vehicleMarkersRef.current.delete(id);
      }
    }

    for (const vehicle of domMarkerVehicles) {
      const colors = statusColors(vehicle.displayStatus);
      const statusText = statusTextMap[vehicle.displayStatus];
      const symbol = statusSymbol(vehicle.displayStatus);
      const timeFormatted = formatVehicleUpdatedTimeLabel(vehicle.updatedAt);
      const updatedLine = formatUpdatedAtText(timeFormatted);

      const popupHtml = buildVehiclePopupHtml(
        vehicle,
        { licensePlateLabel, assignedVehicleBadgeLabel, driverLabel, noDriverLabel, statusLabel },
        { statusText, symbol, textColor: colors.text, updatedLine },
      );

      const markerOptions = { licensePlateLabel, statusText, symbol, theme };
      const existingMarker = vehicleMarkersRef.current.get(vehicle.id);
      if (existingMarker) {
        existingMarker.setLngLat([vehicle.lng, vehicle.lat]);
        // Heading, status, assignment and theme change in place; the open popup stays attached.
        renderVehicleMarkerElement(existingMarker.getElement(), vehicle, markerOptions);
        existingMarker.getPopup()?.setHTML(popupHtml);
        continue;
      }

      const el = createVehicleMarkerElement(vehicle, markerOptions);

      const popup = new mapboxgl.Popup({ offset: 14, closeButton: true }).setHTML(popupHtml);
      const marker = new mapboxgl.Marker({ element: el, anchor: "center" })
        .setLngLat([vehicle.lng, vehicle.lat])
        .setPopup(popup)
        .addTo(map);

      vehicleMarkersRef.current.set(vehicle.id, marker);
    }
  }, [
    assignedVehicleBadgeLabel,
    mapRef,
    driverLabel,
    formatUpdatedAtText,
    licensePlateLabel,
    mapReady,
    noDriverLabel,
    focusedVehicleId,
    statusLabel,
    statusTextMap,
    // A style switch changes the theme of the vehicle icons.
    styleVersion,
    vehicles,
  ]);

  useVehicleClusterEvents({
    driverLabel,
    licensePlateLabel,
    mapReady,
    mapRef,
    statusLabel,
    statusTextMap,
  });

  useEffect(() => {
    if (!overviewMode || !focusedVehicleId || !mapReady) return;
    const map = mapRef.current;
    const vehicle = vehicles.find((item) => item.id === focusedVehicleId);
    const marker = vehicleMarkersRef.current.get(focusedVehicleId);
    if (!map || !vehicle || !marker) return;
    map.flyTo({
      center: [vehicle.lng, vehicle.lat],
      zoom: Math.max(14, map.getZoom()),
      duration: prefersReducedMotion() ? 0 : 500,
    });
    marker.togglePopup();
  }, [focusedVehicleId, mapReady, mapRef, overviewMode, vehicles]);

  const handleZoomIn = () => {
    const map = mapRef.current;
    if (!map) return;
    map.zoomIn({ duration: prefersReducedMotion() ? 0 : 220 });
  };

  const handleZoomOut = () => {
    const map = mapRef.current;
    if (!map) return;
    map.zoomOut({ duration: prefersReducedMotion() ? 0 : 220 });
  };

  const handleRecenter = () => {
    fitMapToCurrentBounds(true);
  };

  return (
    <div
      className="tms-mapbox-canvas-wrapper"
      style={{ position: "relative", width: "100%", height: "100%", minHeight: compact ? undefined : 300 }}
    >
      <div
        ref={containerRef}
        data-testid="mapbox-dispatch-canvas"
        style={{ width: "100%", height: "100%", minHeight: compact ? undefined : 300, borderRadius: 12, overflow: "hidden" }}
      />

      {/* Bộ nút điều khiển tối giản, kích thước vùng bấm >= 40x40px */}
      {compact ? null : (
        <MapZoomControls
          handleRecenter={handleRecenter}
          handleZoomIn={handleZoomIn}
          handleZoomOut={handleZoomOut}
          recenterLabel={recenterLabel}
          zoomInLabel={zoomInLabel}
          zoomOutLabel={zoomOutLabel}
        />
      )}
    </div>
  );
};

export default MapboxDispatchMapCanvas;
