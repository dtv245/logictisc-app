import "mapbox-gl/dist/mapbox-gl.css";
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
  buildRouteFeatureCollection,
  buildVehiclesFeatureCollection,
  escapeHtml,
  statusColors,
  statusSymbol,
} from "@/utils/tms-flow/dispatchMapFeatures";
import {
  VEHICLE_CLUSTER_THRESHOLD,
  anchorRouteToStops,
  getRouteMidpointLngLat,
  isValidCoordinatePair,
} from "@/utils/tms-flow/mapbox";
import { computeDispatchMapBounds } from "@/utils/tms-flow/mapboxLoadStops";
import { formatVehicleUpdatedTimeLabel } from "@/utils/tms-flow/mapboxFormat";
import { logger } from "@/lib/logger";
import { useDispatchMapInstance } from "@/hooks/tms-flow/useDispatchMapInstance";
import {
  ROUTE_SOURCE_ID,
  VEHICLES_CLUSTER_SOURCE_ID,
  VEHICLES_CLUSTER_CIRCLE_LAYER_ID,
  VEHICLES_UNCLUSTERED_LAYER_ID,
  prefersReducedMotion,
} from "@/lib/mapbox/dispatchMapStyle";
import {
  buildStopPopupHtml,
  buildVehiclePopupHtml,
  buildWaypointPopupHtml,
  createRouteBadgeElement,
  createStopMarkerElement,
  createWaypointMarkerElement,
  createVehicleMarkerElement,
  renderVehicleMarkerElement,
  STOP_MARKER_OPTIONS,
  stopPopupOffset,
} from "@/lib/mapbox/dispatchMapMarkers";
import { detectMapTheme } from "@/lib/mapbox/registerMapIcons";

export interface MapboxDispatchMapCanvasProps {
  accessToken: string;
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
  overviewMode = false,
  focusedVehicleId,
  isDarkTheme = false,
  primaryColor = "#1a73e8",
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
            padding: { top: 72, right: 56, bottom: 88, left: 56 },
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
    [boundsBox, mapRef, selectedLoadId],
  );


  // Update route GeoJSON source & midpoint badge when selected load or route changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) {
      return;
    }

    const anchoredRoute = isFallbackStraightLine
      ? routeCoordinates
      : anchorRouteToStops(routeCoordinates, pickup, delivery);

    const routeSource = map.getSource(ROUTE_SOURCE_ID) as mapboxgl.GeoJSONSource | undefined;
    if (routeSource && typeof routeSource.setData === "function") {
      routeSource.setData(buildRouteFeatureCollection(anchoredRoute, isFallbackStraightLine));
    }

    // Update A / B stop markers (ghim dùng chung trong mapIcons, mũi ghim chạm đúng [lng, lat])
    const theme = detectMapTheme(map);
    for (const marker of stopMarkersRef.current) {
      marker.remove();
    }
    stopMarkersRef.current = [];

    const stops: DispatchMapStopInfo[] = [];
    if (pickup && pickup.hasValidCoordinates && isValidCoordinatePair(pickup.lat, pickup.lng)) {
      stops.push(pickup);
    }
    if (delivery && delivery.hasValidCoordinates && isValidCoordinatePair(delivery.lat, delivery.lng)) {
      stops.push(delivery);
    }

    for (const stop of stops) {
      const title = stop.kind === "pickup" ? pickupTitle : deliveryTitle;
      const el = createStopMarkerElement(stop, title, theme);
      const popupHtml = buildStopPopupHtml(stop, title);

      const popup = new mapboxgl.Popup({ offset: stopPopupOffset(), closeButton: true }).setHTML(popupHtml);
      const marker = new mapboxgl.Marker({
        element: el,
        anchor: STOP_MARKER_OPTIONS.anchor,
        offset: [...STOP_MARKER_OPTIONS.offset],
      })
        .setLngLat([stop.lng as number, stop.lat as number])
        .setPopup(popup)
        .addTo(map);

      stopMarkersRef.current.push(marker);
    }

    for (const waypoint of waypoints) {
      if (!isValidCoordinatePair(waypoint.lat, waypoint.lng)) continue;
      const title = waypoint.kind === "pickup" ? pickupTitle : deliveryTitle;
      const marker = new mapboxgl.Marker({ element: createWaypointMarkerElement(waypoint, title), anchor: "center" })
        .setLngLat([waypoint.lng, waypoint.lat])
        .setPopup(new mapboxgl.Popup({ offset: 14, closeButton: true }).setHTML(buildWaypointPopupHtml(waypoint, title)))
        .addTo(map);
      // Cùng vòng đời với ghim A/B: được gỡ ở lần cập nhật sau và khi unmount.
      stopMarkersRef.current.push(marker);
    }

    // Update midpoint distance/duration label
    midpointMarkerRef.current?.remove();
    midpointMarkerRef.current = null;

    if (routeBadgeText && !isFallbackStraightLine && routeCoordinates.length >= 2) {
      const midpoint = getRouteMidpointLngLat(routeCoordinates);
      if (midpoint) {
        const badgeEl = createRouteBadgeElement(routeBadgeText);

        midpointMarkerRef.current = new mapboxgl.Marker({
          element: badgeEl,
          anchor: "bottom",
          offset: [0, -8],
        })
          .setLngLat(midpoint)
          .addTo(map);
      }
    }

    fitMapToCurrentBounds(false);
  }, [
    mapRef,
    delivery,
    deliveryTitle,
    fitMapToCurrentBounds,
    isFallbackStraightLine,
    mapReady,
    pickup,
    pickupTitle,
    routeBadgeText,
    routeCoordinates,
    waypoints,
    // A style switch changes the theme of the pins.
    styleVersion,
  ]);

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

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const handleClusterClick = (event: mapboxgl.MapMouseEvent) => {
      const feature = map.queryRenderedFeatures(event.point, {
        layers: [VEHICLES_CLUSTER_CIRCLE_LAYER_ID],
      })[0];
      const clusterId = Number(feature?.properties?.cluster_id);
      const geometry = feature?.geometry;
      const source = map.getSource(VEHICLES_CLUSTER_SOURCE_ID) as mapboxgl.GeoJSONSource | undefined;
      if (!source || !Number.isFinite(clusterId) || geometry?.type !== "Point") return;

      source.getClusterExpansionZoom(clusterId, (error, zoom) => {
        if (error || typeof zoom !== "number" || !Number.isFinite(zoom)) return;
        map.easeTo({
          center: geometry.coordinates as [number, number],
          zoom,
          duration: prefersReducedMotion() ? 0 : 350,
        });
      });
    };

    const handleVehiclePointClick = (event: mapboxgl.MapMouseEvent) => {
      const feature = map.queryRenderedFeatures(event.point, {
        layers: [VEHICLES_UNCLUSTERED_LAYER_ID],
      })[0];
      if (feature?.geometry.type !== "Point") return;
      const properties = feature.properties ?? {};
      const plate = String(properties.licensePlate ?? "");
      const driver = String(properties.driverName ?? "");
      const status = statusTextMap[String(properties.displayStatus) as DispatchMapVehicleStatus] ?? statusTextMap.unknown;
      const content = `
        <div style="font-size:13px;line-height:1.5;color:#0f172a;min-width:180px;">
          <strong>${escapeHtml(licensePlateLabel)}:</strong> ${escapeHtml(plate)}
          ${driver ? `<div><strong>${escapeHtml(driverLabel)}:</strong> ${escapeHtml(driver)}</div>` : ""}
          <div><strong>${escapeHtml(statusLabel)}:</strong> ${escapeHtml(status)}</div>
        </div>
      `;
      new mapboxgl.Popup({ closeButton: true, offset: 12 })
        .setLngLat(feature.geometry.coordinates as [number, number])
        .setHTML(content)
        .addTo(map);
    };

    const setPointer = () => { map.getCanvas().style.cursor = "pointer"; };
    const clearPointer = () => { map.getCanvas().style.cursor = ""; };
    map.on("click", VEHICLES_CLUSTER_CIRCLE_LAYER_ID, handleClusterClick);
    map.on("click", VEHICLES_UNCLUSTERED_LAYER_ID, handleVehiclePointClick);
    map.on("mouseenter", VEHICLES_CLUSTER_CIRCLE_LAYER_ID, setPointer);
    map.on("mouseleave", VEHICLES_CLUSTER_CIRCLE_LAYER_ID, clearPointer);
    map.on("mouseenter", VEHICLES_UNCLUSTERED_LAYER_ID, setPointer);
    map.on("mouseleave", VEHICLES_UNCLUSTERED_LAYER_ID, clearPointer);
    return () => {
      map.off("click", VEHICLES_CLUSTER_CIRCLE_LAYER_ID, handleClusterClick);
      map.off("click", VEHICLES_UNCLUSTERED_LAYER_ID, handleVehiclePointClick);
      map.off("mouseenter", VEHICLES_CLUSTER_CIRCLE_LAYER_ID, setPointer);
      map.off("mouseleave", VEHICLES_CLUSTER_CIRCLE_LAYER_ID, clearPointer);
      map.off("mouseenter", VEHICLES_UNCLUSTERED_LAYER_ID, setPointer);
      map.off("mouseleave", VEHICLES_UNCLUSTERED_LAYER_ID, clearPointer);
    };
  }, [driverLabel, licensePlateLabel, mapReady, mapRef, statusLabel, statusTextMap]);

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
      style={{ position: "relative", width: "100%", height: "100%", minHeight: 300 }}
    >
      <div
        ref={containerRef}
        data-testid="mapbox-dispatch-canvas"
        style={{ width: "100%", height: "100%", minHeight: 300, borderRadius: 12, overflow: "hidden" }}
      />

      {/* Bộ nút điều khiển tối giản, kích thước vùng bấm >= 40x40px */}
      <div
        className="tms-mapbox-controls"
        style={{
          position: "absolute",
          top: 12,
          right: 12,
          zIndex: 10,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <button
          type="button"
          onClick={handleRecenter}
          data-testid="mapbox-recenter-btn"
          aria-label={recenterLabel}
          style={{
            minHeight: 40,
            padding: "0 12px",
            borderRadius: 8,
            border: "1px solid #cbd5e1",
            background: "#ffffff",
            color: "#0f172a",
            fontWeight: 600,
            fontSize: 13,
            cursor: "pointer",
            boxShadow: "0 2px 6px rgba(15,23,42,0.12)",
          }}
        >
          ⌖ {recenterLabel}
        </button>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            borderRadius: 8,
            overflow: "hidden",
            border: "1px solid #cbd5e1",
            background: "#ffffff",
            boxShadow: "0 2px 6px rgba(15,23,42,0.12)",
          }}
        >
          <button
            type="button"
            onClick={handleZoomIn}
            data-testid="mapbox-zoom-in-btn"
            aria-label={zoomInLabel}
            title={zoomInLabel}
            style={{
              minWidth: 40,
              minHeight: 40,
              border: "none",
              borderBottom: "1px solid #e2e8f0",
              background: "#ffffff",
              color: "#0f172a",
              fontSize: 18,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            +
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            data-testid="mapbox-zoom-out-btn"
            aria-label={zoomOutLabel}
            title={zoomOutLabel}
            style={{
              minWidth: 40,
              minHeight: 40,
              border: "none",
              background: "#ffffff",
              color: "#0f172a",
              fontSize: 18,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            −
          </button>
        </div>
      </div>
    </div>
  );
};

export default MapboxDispatchMapCanvas;
