/**
 * SPLIT-02: creates one Mapbox GL map for the dispatch canvas and removes it
 * on unmount; switches light/dark style without recreating the map.
 * Moved from components/tms-flow/MapboxDispatchMapCanvas.tsx.
 */
import mapboxgl from "mapbox-gl";
import { type RefObject, useEffect, useRef, useState } from "react";

import { logger } from "@/lib/logger";
import { DEFAULT_VIETNAM_CENTER, customizeMapboxStyleLayers } from "@/lib/mapbox/dispatchMapStyle";
import { detectMapTheme, installMapIcons } from "@/lib/mapbox/registerMapIcons";
import { releaseMapboxContext } from "@/lib/mapbox/mapboxContext";

interface UseDispatchMapInstanceOptions {
  containerRef: RefObject<HTMLDivElement | null>;
  accessToken: string;
  overviewMode: boolean;
  styleUrl: string;
  primaryColor: string;
  onMapUnavailable?: (reason: string) => void;
  /** Removes the markers the canvas added, right before the map is removed. */
  onDispose?: () => void;
}

export function useDispatchMapInstance({
  containerRef,
  accessToken,
  overviewMode,
  styleUrl,
  primaryColor,
  onMapUnavailable,
  onDispose,
}: UseDispatchMapInstanceOptions) {
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const styleReadyRef = useRef<boolean>(false);
  const currentStyleUrlRef = useRef<string>("");
  const [mapReady, setMapReady] = useState(false);
  // Bumped on every style load (light ↔ dark): DOM markers redraw for the new theme.
  const [styleVersion, setStyleVersion] = useState(0);

  // Initialize ONE Mapbox GL instance on mount, remove on unmount
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) {
      return;
    }

    if (typeof mapboxgl.supported === "function" && !mapboxgl.supported()) {
      logger.warn("[MapboxDispatchMapCanvas] WebGL is unavailable; the map cannot be initialized.");
      onMapUnavailable?.("webgl_unsupported");
      return;
    }

    try {
      mapboxgl.accessToken = accessToken;
      currentStyleUrlRef.current = styleUrl;

      const map = new mapboxgl.Map({
        container,
        style: styleUrl,
        center: DEFAULT_VIETNAM_CENTER,
        zoom: 5.5,
        ...(overviewMode ? { minZoom: 4 } : {}),
        pitch: 0,
        bearing: 0,
        pitchWithRotate: false,
        dragRotate: false,
        cooperativeGestures: true,
        attributionControl: true,
        // Same paint-oriented options as MapShell: content is unchanged.
        antialias: false,
        collectResourceTiming: false,
        fadeDuration: 0,
        maxTileCacheSize: 96,
        refreshExpiredTiles: false,
        renderWorldCopies: false,
      });

      mapRef.current = map;
      // Shared icon set: reloaded after each light/dark setStyle, which drops runtime images.
      const uninstallMapIcons = installMapIcons(map, detectMapTheme, (error) => {
        logger.warn("[MapboxDispatchMapCanvas] Map icons could not be loaded.", error);
      });

      const handleLoad = () => {
        styleReadyRef.current = true;
        customizeMapboxStyleLayers(map, primaryColor);
        setMapReady(true);
      };

      const handleStyleLoad = () => {
        styleReadyRef.current = true;
        customizeMapboxStyleLayers(map, primaryColor);
        setStyleVersion((version) => version + 1);
      };

      const handleError = (event: { error?: Error }) => {
        if (!styleReadyRef.current && event?.error) {
          logger.warn("[MapboxDispatchMapCanvas] Map initialization failed before the style loaded.");
          onMapUnavailable?.("map_init_error");
        }
      };

      map.on("load", handleLoad);
      map.on("style.load", handleStyleLoad);
      map.on("error", handleError);

      let resizeObserver: ResizeObserver | null = null;
      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => {
          mapRef.current?.resize();
        });
        resizeObserver.observe(container);
      }

      return () => {
        resizeObserver?.disconnect();
        uninstallMapIcons();
        onDispose?.();
        styleReadyRef.current = false;
        releaseMapboxContext(map);
        map.remove();
        mapRef.current = null;
      };
    } catch {
      logger.warn("[MapboxDispatchMapCanvas] Map initialization threw an exception.");
      onMapUnavailable?.("map_exception");
      return;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- create the map once per token/mode; callbacks and data sync in their own effects
  }, [accessToken, overviewMode]);

  // Switch light-v11 / dark-v11 theme without recreating Map instance
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleReadyRef.current) {
      return;
    }
    if (currentStyleUrlRef.current !== styleUrl) {
      currentStyleUrlRef.current = styleUrl;
      try {
        map.setStyle(styleUrl);
      } catch {
        logger.warn("[MapboxDispatchMapCanvas] Could not update the map style.");
      }
    }
  }, [styleUrl]);

  return { mapRef, mapReady, styleVersion };
}
