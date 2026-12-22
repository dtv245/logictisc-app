import mapboxgl, { type GeoJSONSource, type Map as MapboxMap, type MapLayerMouseEvent, type MapMouseEvent } from "mapbox-gl";
import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";

import type { DispatchMapStopInfo, DispatchMapVehicleInput, MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import type { DispatchLoadStopSource } from "@/utils/tms-flow/mapbox";
import {
  anchorRouteToStops,
  extractLoadStopInfo,
  formatVietnameseRouteBadge,
  isValidCoordinatePair,
  normalizeDispatchMapVehicles,
} from "@/utils/tms-flow/mapbox";

import { useMap } from "@/components/map/MapContext";
import {
  safelyGetLayer,
  safelyGetSource,
  safelyRemoveImage,
  safelyRemoveLayer,
  safelyRemoveSource,
} from "@/components/map/mapStyleSafety";
import { useFocusVehicle } from "@/components/map/useFocusVehicle";
import { VehicleLayer } from "@/components/map/VehicleLayer";
import { isStalePositionForLoad, resolveFocusVehicle } from "@/components/map/vehicleLayer.utils";
import type { VehicleLayerItem } from "@/components/map/vehicleLayer.types";
import { logger } from "@/lib/logger";
import { buildStopPopupHtml, stopPopupOffset } from "@/lib/mapbox/dispatchMapMarkers";
import { MAP_ICON_ANCHOR, MAP_ICON_PALETTE } from "@/lib/mapbox/mapIcons";
import { detectMapTheme, mapIconImageId } from "@/lib/mapbox/registerMapIcons";

/**
 * Different screens can share one Mapbox instance (see MapShell), so each
 * caller gets its own layer ids. Dispatch keeps the historical "dispatch"
 * prefix; the trip board uses "trip" and cannot remove dispatch layers when
 * the two screens swap.
 */
const layerIds = (prefix: string) => ({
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

interface DispatchMapLayersProps {
  load?: DispatchLoadStopSource | null;
  vehicles: readonly DispatchMapVehicleInput[];
  routeCoordinates: readonly MapboxLngLat[];
  isRouteLoading?: boolean;
  isRouteError?: boolean;
  isFallbackStraightLine?: boolean;
  focusVehicleId?: string | null;
  focusVehicleNumber?: string | null;
  distanceMeters?: number | null;
  durationSeconds?: number | null;
  onVehicleSelect?: (id: string) => void;
  /** Layer-id prefix so screens sharing the map never remove each other. */
  layerPrefix?: string;
  /** Nếu true, ưu tiên camera tập trung vào xe được focus thay vì fitBounds toàn tuyến */
  autoFitVehicle?: boolean;
  /**
   * Other vehicles while one is focused: "dim" (faint, no label; Duyệt AI, Theo dõi xe)
   * or "hide" once a load is open (Điều phối).
   */
  otherVehicles?: "dim" | "hide";
  /** Keep a moving vehicle route anchored at its current position instead of the saved pickup. */
  anchorOriginToPickup?: boolean;
}

interface PointCollection {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    geometry: { type: "Point"; coordinates: [number, number] };
    properties: { badge: "A" | "B"; done: boolean };
  }>;
}

/** Feature id of the (single) route line, for its "highlighted" feature state. */
const ROUTE_FEATURE_ID = 1;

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

function buildStopCollection(load?: DispatchLoadStopSource | null): PointCollection {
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

function buildRouteCollection(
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

function addDispatchLayers(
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
        "line-color": "#1a73e8",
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

function createVehicleItems(vehicles: readonly DispatchMapVehicleInput[]): VehicleLayerItem[] {
  return normalizeDispatchMapVehicles([...vehicles]).map((vehicle) => ({
    id: vehicle.id,
    lng: vehicle.lng,
    lat: vehicle.lat,
    bearing: vehicle.heading,
    // Out-of-service, maintenance and signal-lost trucks keep their own icon; only
    // otherwise does speed decide between moving and idle.
    status:
      vehicle.displayStatus === "signal_lost" ||
      vehicle.displayStatus === "maintenance" ||
      vehicle.displayStatus === "out_of_service"
        ? vehicle.displayStatus
        : typeof vehicle.speedKmh === "number" && vehicle.speedKmh > 0
          ? "moving"
          : vehicle.displayStatus === "in_use"
            ? "moving"
            : vehicle.displayStatus === "available"
              ? "idle"
              : vehicle.speedKmh === 0
                ? "idle"
                : "unknown",
    label: vehicle.licensePlate,
    code: vehicle.truckNumber,
    updatedAt: vehicle.updatedAt,
  }));
}

function useDispatchMapSources({
  layerPrefix = "dispatch",
  load,
  routeCoordinates,
  isFallbackStraightLine,
  anchorOriginToPickup = true,
}: Pick<
  DispatchMapLayersProps,
  "layerPrefix" | "load" | "routeCoordinates" | "isFallbackStraightLine" | "anchorOriginToPickup"
>) {
  const map = useMap();
  const ids = useMemo(() => layerIds(layerPrefix), [layerPrefix]);
  const latestRef = useRef({ load, routeCoordinates, isFallbackStraightLine, anchorOriginToPickup });

  useEffect(() => {
    latestRef.current = { load, routeCoordinates, isFallbackStraightLine, anchorOriginToPickup };
  }, [anchorOriginToPickup, isFallbackStraightLine, load, routeCoordinates]);

  useEffect(() => {
    let disposed = false;
    const install = () => {
      if (disposed) return;
      try {
        // `isStyleLoaded()` is transiently false while tiles/sprites load, and
        // `style.load` may already have fired before this component mounted.
        // The style object is enough to add sources/layers; failures retry on
        // the next load/style.load event.
        if (!map.getStyle()) return;
        const latest = latestRef.current;
        addDispatchLayers(
          map,
          layerPrefix,
          latest.load,
          latest.routeCoordinates,
          latest.isFallbackStraightLine,
          latest.anchorOriginToPickup,
        );
      } catch {
        logger.warn("[DispatchMapLayers] Load route layers could not be added to the current map style.");
      }
    };
    map.on("style.load", install);
    map.on("load", install);
    install();
    return () => {
      disposed = true;
      try {
        map.off("style.load", install);
        map.off("load", install);
      } catch {
        // The map may already be disposing after a WebGL context loss.
      }
      [ids.stopsLayer, ids.stopDotsLayer, ids.routeLayer, ids.routeCasingLayer].forEach((id) =>
        safelyRemoveLayer(map, id),
      );
      [ids.stopsSource, ids.routeSource].forEach((id) => safelyRemoveSource(map, id));
      // The shared ceta-* icons belong to installMapIcons and stay; only legacy images go.
      [ids.legacyPickupImage, ids.legacyDeliveryImage].forEach((id) => safelyRemoveImage(map, id));
    };
  }, [ids, layerPrefix, map]);

  useEffect(() => {
    try {
      if (!map.getStyle()) return;
      const routeSource = safelyGetSource<GeoJSONSource>(map, ids.routeSource);
      const stopsSource = safelyGetSource<GeoJSONSource>(map, ids.stopsSource);
      const stopsLayer = safelyGetLayer(map, ids.stopsLayer);
      const stopDotsLayer = safelyGetLayer(map, ids.stopDotsLayer);
      const routeLayer = safelyGetLayer(map, ids.routeLayer);
      const routeCasingLayer = safelyGetLayer(map, ids.routeCasingLayer);

      if (
        !routeSource ||
        !stopsSource ||
        !stopsLayer ||
        !stopDotsLayer ||
        !routeLayer ||
        !routeCasingLayer
      ) {
        addDispatchLayers(map, layerPrefix, load, routeCoordinates, isFallbackStraightLine, anchorOriginToPickup);
        return;
      }

      routeSource.setData(buildRouteCollection(routeCoordinates, load, anchorOriginToPickup) as never);
      stopsSource.setData(buildStopCollection(load) as never);
      map.setPaintProperty(ids.routeCasingLayer, "line-opacity", isFallbackStraightLine ? 0 : 0.95);
      map.setPaintProperty(ids.routeLayer, "line-dasharray", isFallbackStraightLine ? [2, 1.5] : [1, 0]);
    } catch {
      // Updates are retried by the next style.load event after restoration.
    }
  }, [anchorOriginToPickup, ids, isFallbackStraightLine, layerPrefix, load, map, routeCoordinates]);

  useDispatchMapInteractions(map, ids, load);
}

/**
 * Clicking a stop pin opens its pickup / delivery details; clicking the route highlights it, and
 * clicking anywhere else clears the highlight. Handlers are bound to layer ids, so they survive
 * a style reload (the layers are re-added under the same ids).
 */
function useDispatchMapInteractions(
  map: MapboxMap,
  ids: ReturnType<typeof layerIds>,
  load: DispatchLoadStopSource | null | undefined,
) {
  const { t } = useTranslation();
  const stopsRef = useRef<{ A?: DispatchMapStopInfo; B?: DispatchMapStopInfo }>({});
  const titlesRef = useRef({ A: "", B: "" });

  useEffect(() => {
    const info = extractLoadStopInfo(load);
    stopsRef.current = info ? { A: info.pickup, B: info.delivery } : {};
    titlesRef.current = { A: t("tmsDispatch.map.origin"), B: t("tmsDispatch.map.destination") };
  }, [load, t]);

  useEffect(() => {
    let popup: mapboxgl.Popup | null = null;
    let highlighted = false;

    const setHighlight = (next: boolean) => {
      if (highlighted === next) return;
      highlighted = next;
      try {
        if (safelyGetSource(map, ids.routeSource)) {
          map.setFeatureState({ source: ids.routeSource, id: ROUTE_FEATURE_ID }, { highlighted: next });
        }
      } catch {
        // The style may be reloading; the next click sets the state again.
      }
    };
    const handleStopClick = (event: MapLayerMouseEvent) => {
      const raw: unknown = event.features?.[0]?.properties?.badge;
      const badge = raw === "A" || raw === "B" ? raw : null;
      const stop = badge ? stopsRef.current[badge] : undefined;
      if (!badge || !stop || stop.lat == null || stop.lng == null || typeof mapboxgl?.Popup !== "function") return;
      try {
        popup?.remove();
        popup = new mapboxgl.Popup({ offset: stopPopupOffset(), closeButton: true })
          .setLngLat([stop.lng, stop.lat])
          .setHTML(buildStopPopupHtml(stop, titlesRef.current[badge]))
          .addTo(map);
      } catch {
        // A click can race with a lost WebGL context.
      }
    };
    const handleMapClick = (event: MapMouseEvent) => {
      try {
        const onRoute = safelyGetLayer(map, ids.routeLayer)
          ? map.queryRenderedFeatures(event.point, { layers: [ids.routeLayer] }).length > 0
          : false;
        setHighlight(onRoute ? !highlighted : false);
      } catch {
        // Ignore clicks while the style is restoring.
      }
    };
    const setCursor = (cursor: string) => () => {
      try {
        map.getCanvas().style.cursor = cursor;
      } catch {
        // Ignore pointer events while the map canvas is restoring.
      }
    };
    const pointer = setCursor("pointer");
    const reset = setCursor("");

    map.on("click", ids.stopsLayer, handleStopClick);
    map.on("click", handleMapClick);
    for (const layerId of [ids.stopsLayer, ids.routeLayer]) {
      map.on("mouseenter", layerId, pointer);
      map.on("mouseleave", layerId, reset);
    }
    return () => {
      try {
        popup?.remove();
        map.off("click", ids.stopsLayer, handleStopClick);
        map.off("click", handleMapClick);
        for (const layerId of [ids.stopsLayer, ids.routeLayer]) {
          map.off("mouseenter", layerId, pointer);
          map.off("mouseleave", layerId, reset);
        }
      } catch {
        // The map may already be disposing after a WebGL context loss.
      }
    };
  }, [ids, map]);
}

function DispatchMapState({
  load,
  vehicles,
  isRouteLoading,
  isRouteError,
  isFallbackStraightLine,
  distanceMeters,
  durationSeconds,
  focusVehicleId,
  focusVehicleNumber,
}: DispatchMapLayersProps) {
  const { t } = useTranslation();
  const stopInfo = useMemo(() => extractLoadStopInfo(load), [load]);
  const hasCoordinates = Boolean(stopInfo?.pickup.hasValidCoordinates && stopInfo.delivery.hasValidCoordinates);
  // Demo/E2E rows can share one coordinate for A and B; there is no route to
  // draw, and saying "route failed" would be misleading.
  const samePoint = Boolean(
    hasCoordinates &&
      stopInfo?.pickup.lat === stopInfo?.delivery.lat &&
      stopInfo?.pickup.lng === stopInfo?.delivery.lng,
  );
  const hasAssignedTruck = Boolean(
    load?.assignedTruckId?.trim() || load?.assignedTruckNumber?.trim() || focusVehicleId || focusVehicleNumber,
  );
  const assignedLocation = vehicles.some((vehicle) => {
    const numbersToMatch = [load?.assignedTruckNumber, focusVehicleNumber]
      .filter((value): value is string => Boolean(value))
      .map((value) => value.toLowerCase());
    const matches = (load?.assignedTruckId && vehicle.id === load.assignedTruckId) ||
      (focusVehicleId && vehicle.id === focusVehicleId) ||
      numbersToMatch.includes(vehicle.number?.toLowerCase() ?? "") ||
      numbersToMatch.includes(vehicle.licensePlate?.toLowerCase() ?? "");
    return Boolean(matches && isValidCoordinatePair(vehicle.currentLocationLatitude, vehicle.currentLocationLongitude));
  });
  const routeFailed =
    hasCoordinates &&
    !samePoint &&
    !isRouteLoading &&
    (isRouteError || isFallbackStraightLine);
  const coordinateMessage = samePoint
    ? t("tmsDispatch.map.samePointTitle", {
        defaultValue:
          "Điểm lấy hàng và điểm giao hàng trùng nhau nên không có đường đi để vẽ.",
      })
    : !hasCoordinates
      ? !stopInfo?.pickup.hasValidCoordinates && !stopInfo?.delivery.hasValidCoordinates
        ? t("tmsDispatch.map.missingBothCoordinatesTitle")
        : !stopInfo?.pickup.hasValidCoordinates
          ? t("tmsDispatch.map.missingPickupCoordinates")
          : t("tmsDispatch.map.missingDeliveryCoordinates")
      : null;
  const messages = [
    load && coordinateMessage
      ? `${coordinateMessage}. ${t("tmsDispatch.map.checkLoadAddressHint")}.`
      : null,
    routeFailed ? t("tmsDispatch.map.routeCalculationFailed") : null,
    load && !hasAssignedTruck ? t("tmsDispatch.map.noTruckAssigned") : null,
    load && hasAssignedTruck && !assignedLocation ? t("tmsDispatch.map.noAssignedVehicleLocation") : null,
    load && hasCoordinates && isRouteLoading ? t("tmsDispatch.map.routeLoading") : null,
  ].filter((message): message is string => Boolean(message));
  const routeBadge = !samePoint && !routeFailed && !isRouteLoading
    ? formatVietnameseRouteBadge(distanceMeters, durationSeconds)
    : null;

  return (
    <div className="map-shell__hud">
      {messages.length > 0 ? (
        <div className="map-shell__dispatch-status" data-testid="dispatch-map-status-banner" role="status">
          <strong><span aria-hidden="true">ⓘ</span> {messages[0]}</strong>
          {messages.slice(1).map((message) => <span key={message}>{message}</span>)}
        </div>
      ) : null}
      {load ? (
        <span data-testid="dispatch-map-text-summary">
          <strong>{t("tmsDispatch.map.distanceDurationLabel")}:</strong> {routeBadge ?? "—"}
        </span>
      ) : null}
    </div>
  );
}

const toLngLat = (point?: { hasValidCoordinates: boolean; lat: number | null; lng: number | null } | null) =>
  point?.hasValidCoordinates && point.lat != null && point.lng != null ? ([point.lng, point.lat] as const) : null;

export function DispatchMapLayers(props: DispatchMapLayersProps) {
  const { t } = useTranslation();
  const { load, vehicles, routeCoordinates, focusVehicleId, focusVehicleNumber, autoFitVehicle, otherVehicles = "dim" } = props;
  const stopInfo = useMemo(() => extractLoadStopInfo(load), [load]);
  const vehicleItems = useMemo(() => createVehicleItems(vehicles), [vehicles]);
  const assignedVehicle = resolveFocusVehicle(vehicleItems, { focusVehicleId, focusVehicleNumber, load });
  const selectedVehicleId = assignedVehicle?.id;
  // Điều phối: once a load is open, only its own truck stays on the map.
  const shownVehicles = useMemo(
    () =>
      (otherVehicles === "hide" && load
        ? vehicleItems.filter((vehicle) => vehicle.id === selectedVehicleId)
        : vehicleItems
      ).map((vehicle) =>
        vehicle.id === selectedVehicleId && isStalePositionForLoad(vehicle, load)
          ? {
              ...vehicle,
              stale: true,
              label: `${vehicle.label ?? vehicle.id} · ${t("tmsDispatch.map.staleLocationShort")}`,
            }
          : vehicle,
      ),
    [load, otherVehicles, selectedVehicleId, t, vehicleItems],
  );

  useDispatchMapSources(props);

  const pickup = load ? toLngLat(stopInfo?.pickup) : null;
  const dropoff = load ? toLngLat(stopInfo?.delivery) : null;
  const vehiclePoint = assignedVehicle ? ([assignedVehicle.lng, assignedVehicle.lat] as const) : null;
  const mode = autoFitVehicle ? "vehicle" : "fit";
  const hasRoute = Boolean(load) && routeCoordinates.length > 1;
  useFocusVehicle({
    focusKey: [
      selectedVehicleId ?? "",
      load?.id ?? "",
      pickup?.join(",") ?? "",
      dropoff?.join(",") ?? "",
      hasRoute ? routeCoordinates.length : 0,
      mode,
      vehiclePoint ? "located" : "",
      load || vehiclePoint ? "" : vehicleItems.length > 0,
    ].join("|"),
    vehicle: vehiclePoint,
    pickup,
    dropoff,
    route: hasRoute ? routeCoordinates : [],
    mode,
    neighbours: shownVehicles
      .filter((vehicle) => vehicle.id !== selectedVehicleId)
      .map((vehicle) => [vehicle.lng, vehicle.lat] as const),
    overview: shownVehicles.map((vehicle) => [vehicle.lng, vehicle.lat] as const),
  });

  return (
    <>
      <VehicleLayer
        onSelect={props.onVehicleSelect}
        vehicles={shownVehicles}
        selectedId={selectedVehicleId}
      />
      <DispatchMapState {...props} />
    </>
  );
}
