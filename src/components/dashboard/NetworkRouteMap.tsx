import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import type { LatLngBounds, LayerGroup, Map as LeafletMap, TileLayer } from "leaflet";
import { Layers2, LocateFixed } from "lucide-react";
import "leaflet/dist/leaflet.css";
import { createLocaleLabels, resolveSupportedLocale } from "@/locales";
import type {
  NetworkMapMarker,
  NetworkRouteMapProps,
} from "@/types/dashboard/network-map.types";
import "@/components/dashboard/NetworkRouteMap.scss";

interface MapEngine {
  leaflet: typeof import("leaflet");
  map: LeafletMap;
  overlays: LayerGroup;
  tiles: TileLayer;
}

/** Small SVG/raster map: no WebGL context, including on browsers without GPU support. */
const mapLabelKeys = ["canvas", "loading", "initError", "retry", "tilesError", "reloadTiles", "fitVehicles", "showProposed", "attribution"] as const;
const emptyMarkers: readonly NetworkMapMarker[] = [];

export function NetworkRouteMap({ vehicles, routes, markers = emptyMarkers, highlightedVehicleId, locale }: NetworkRouteMapProps): ReactElement {
  const { i18n } = useTranslation();
  const activeLocale = resolveSupportedLocale(locale ?? i18n.resolvedLanguage);
  const text = createLocaleLabels(i18n.getFixedT(activeLocale), "dashboard.opsView.panels.map", mapLabelKeys);
  const containerRef = useRef<HTMLDivElement>(null);
  const [engine, setEngine] = useState<MapEngine>();
  const [error, setError] = useState(false);
  const [tileError, setTileError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [showProposed, setShowProposed] = useState(true);
  const boundsRef = useRef<LatLngBounds>();

  useEffect(() => {
    let disposed = false;
    let map: LeafletMap | undefined;
    let observer: ResizeObserver | undefined;

    void import("leaflet").then((leaflet) => {
      if (disposed || !containerRef.current) return;
      setError(false);
      setTileError(false);
      map = leaflet.map(containerRef.current, {
        preferCanvas: false,
        scrollWheelZoom: false,
        zoomControl: true,
        zoomAnimation: false,
        fadeAnimation: false,
      });
      map.zoomControl.setPosition("topright");
      const tiles = leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: `&copy; <a href="https://www.openstreetmap.org/copyright">${text.attribution}</a>`,
        maxZoom: 19,
        className: "dashboard-network-map__tile",
      });
      tiles.on("tileerror", () => { if (!disposed) setTileError(true); });
      tiles.on("tileload", () => { if (!disposed) setTileError(false); });
      tiles.addTo(map);
      const overlays = leaflet.layerGroup().addTo(map);
      const activeMap = map;
      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(() => activeMap.invalidateSize({ pan: false }));
        observer.observe(containerRef.current);
      }
      setEngine({ leaflet, map, overlays, tiles });
    }).catch(() => {
      if (!disposed) {
        observer?.disconnect();
        map?.remove();
        map = undefined;
        setError(true);
      }
    });

    return () => {
      disposed = true;
      observer?.disconnect();
      map?.remove();
    };
  }, [attempt, text.attribution]);

  useEffect(() => {
    if (!engine || error) return;
    const { leaflet, map, overlays } = engine;
    overlays.clearLayers();
    const bounds = leaflet.latLngBounds([]);
    const highlightedBounds = leaflet.latLngBounds([]);
    routes.forEach((route) => {
      const positions: [number, number][] = route.coordinates.map(([longitude, latitude]) => [latitude, longitude]);
      if (!route.isProposed || showProposed) leaflet.polyline(positions, {
        color: route.isProposed || route.isHighlighted
          ? "#8150ff"
          : route.status === "delayed"
            ? "#ff5466"
            : "#343630",
        weight: route.isHighlighted ? 5 : 3,
        opacity: route.isHighlighted ? .95 : .85,
        ...(route.isProposed ? { dashArray: "6 6" } : {}),
      }).addTo(overlays);
      positions.forEach((position) => {
        bounds.extend(position);
        if (highlightedVehicleId) highlightedBounds.extend(position);
      });
    });
    vehicles.forEach((vehicle) => {
      const position: [number, number] = [vehicle.latitude, vehicle.longitude];
      const icon = document.createElement("span");
      icon.className = `dashboard-network-map__vehicle dashboard-network-map__vehicle--${vehicle.status}`;
      const isHighlighted = vehicle.id === highlightedVehicleId;
      if (isHighlighted) icon.classList.add("is-highlighted");
      if (vehicle.avatarUrl) {
        const avatar = document.createElement("img");
        avatar.src = vehicle.avatarUrl;
        avatar.alt = "";
        icon.append(avatar);
      } else icon.textContent = vehicle.status === "delayed" ? "!" : "▰";
      const markerSize = isHighlighted ? 28 : 20;
      const marker = leaflet.marker(position, { icon: leaflet.divIcon({ html: icon, className: "dashboard-network-map__marker", iconSize: [markerSize, markerSize], iconAnchor: [markerSize / 2, markerSize / 2] }), title: vehicle.plate }).addTo(overlays);
      if (isHighlighted) marker.setZIndexOffset(1000);
      const label = document.createElement("span");
      label.className = "dashboard-network-map__vehicle-label";
      const title = document.createElement("strong");
      title.textContent = vehicle.loadReference || vehicle.plate;
      label.append(title);
      if (vehicle.delayMinutes != null) {
        const delay = document.createElement("small");
        delay.textContent = `${vehicle.delayMinutes > 0 ? "+" : ""}${vehicle.delayMinutes} min${vehicle.roadLabel ? ` · ${vehicle.roadLabel}` : ""}`;
        label.append(delay);
      }
      marker.bindTooltip(label, { permanent: vehicle.delayMinutes != null, direction: "right", offset: [10, 0], className: "dashboard-network-map__tooltip" });
      bounds.extend(position);
      if (isHighlighted) highlightedBounds.extend(position);
    });
    markers.forEach((point) => {
      const position: [number, number] = [point.latitude, point.longitude];
      const icon = document.createElement("span");
      icon.className = `dashboard-network-map__point dashboard-network-map__point--${point.kind}`;
      icon.textContent = point.kind === "origin" ? "A" : point.kind === "destination" ? "B" : "T";
      const marker = leaflet.marker(position, {
        icon: leaflet.divIcon({
          html: icon,
          className: "dashboard-network-map__marker",
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        }),
        title: point.label,
      }).addTo(overlays);
      const label = document.createElement("span");
      label.className = "dashboard-network-map__point-label";
      label.textContent = point.label;
      marker.bindTooltip(label, {
        direction: "right",
        offset: [10, 0],
        className: "dashboard-network-map__tooltip",
      });
      bounds.extend(position);
      if (highlightedVehicleId) highlightedBounds.extend(position);
    });
    const focusBounds = highlightedVehicleId && highlightedBounds.isValid()
      ? highlightedBounds
      : bounds;
    boundsRef.current = focusBounds;
    if (focusBounds.isValid()) {
      map.fitBounds(focusBounds, { padding: [28, 28], maxZoom: 13, animate: false });
    } else {
      // No points at all: Leaflet has no center until a view is set, which
      // renders a blank canvas. A neutral country-level view keeps the map
      // visible while the caller explains that the route is unavailable.
      map.setView([16.0471, 108.2062], 5);
    }
  }, [engine, error, vehicles, routes, markers, highlightedVehicleId, showProposed]);

  const retry = (): void => {
    setEngine(undefined);
    setAttempt((value) => value + 1);
  };

  return (
    <div className="dashboard-network-map" data-map-engine="leaflet-svg">
      <div className="dashboard-network-map__canvas" ref={containerRef} role="region" aria-label={text.canvas} />
      {!engine && !error && <div className="dashboard-network-map__message" role="status">{text.loading}</div>}
      {error && <div className="dashboard-network-map__message" role="alert">
        <span>{text.initError}</span><button type="button" onClick={retry}>{text.retry}</button>
      </div>}
      {!error && tileError && <div className="dashboard-network-map__tile-error" role="status">
        <span>{text.tilesError}</span>
        <button type="button" onClick={() => engine?.tiles.redraw()}>{text.reloadTiles}</button>
      </div>}
      {engine && !error && <div className="dashboard-network-map__controls">
        <button type="button" aria-label={text.fitVehicles} onClick={() => { if (boundsRef.current?.isValid()) engine.map.fitBounds(boundsRef.current, { padding: [28, 28], maxZoom: 13, animate: false }); }}><LocateFixed size={14} /></button>
        {routes.some((route) => route.isProposed) && <button type="button" aria-label={text.showProposed} aria-pressed={showProposed} onClick={() => setShowProposed((value) => !value)}><Layers2 size={14} /></button>}
      </div>}
    </div>
  );
}
