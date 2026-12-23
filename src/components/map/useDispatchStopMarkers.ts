import mapboxgl from "mapbox-gl";
import { useEffect, type MutableRefObject } from "react";

import type {
  DispatchMapStopInfo,
  DispatchMapWaypoint,
  MapboxLngLat,
} from "@/types/tms-flow/mapbox.types";
import { buildRouteFeatureCollection } from "@/utils/tms-flow/dispatchMapFeatures";
import {
  anchorRouteToStops,
  getRouteMidpointLngLat,
  isValidCoordinatePair,
} from "@/utils/tms-flow/mapbox";
import { ROUTE_SOURCE_ID } from "@/lib/mapbox/dispatchMapStyle";
import {
  buildStopPopupHtml,
  buildWaypointPopupHtml,
  createRouteBadgeElement,
  createStopMarkerElement,
  createWaypointMarkerElement,
  STOP_MARKER_OPTIONS,
  stopPopupOffset,
} from "@/lib/mapbox/dispatchMapMarkers";
import { detectMapTheme } from "@/lib/mapbox/registerMapIcons";

interface UseDispatchStopMarkersOptions {
  delivery: DispatchMapStopInfo | null | undefined;
  deliveryTitle: string;
  fitMapToCurrentBounds: (force?: boolean) => void;
  isFallbackStraightLine: boolean;
  mapReady: boolean;
  mapRef: MutableRefObject<mapboxgl.Map | null>;
  midpointMarkerRef: MutableRefObject<mapboxgl.Marker | null>;
  pickup: DispatchMapStopInfo | null | undefined;
  pickupTitle: string;
  routeBadgeText: string | null | undefined;
  routeCoordinates: MapboxLngLat[];
  stopMarkersRef: MutableRefObject<mapboxgl.Marker[]>;
  styleVersion: number;
  waypoints: DispatchMapWaypoint[];
}

/** Vẽ tuyến, ghim điểm lấy/giao và nhãn quãng đường khi lô hoặc tuyến đổi. */
export const useDispatchStopMarkers = ({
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
}: UseDispatchStopMarkersOptions) => {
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
    midpointMarkerRef,
    stopMarkersRef,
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
};
