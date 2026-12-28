import mapboxgl from "mapbox-gl";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";

import { env } from "@/config/env";
import { releaseMapboxContext } from "@/lib/mapbox/mapboxContext";
import { detectMapTheme, installMapIcons } from "@/lib/mapbox/registerMapIcons";
import { logger } from "@/lib/logger";
import { validateMapboxPublicToken } from "@/utils/tms-flow/mapbox";

const DEFAULT_MAP_CENTER: [number, number] = [106.660172, 10.762622];
const DEFAULT_MAP_ZOOM = 8;
const MIN_MAP_ZOOM = 4;
const DARK_STYLE_URL = "mapbox://styles/mapbox/dark-v11";

interface MapLifecycleRecord {
  map: mapboxgl.Map;
  /** Module-owned child of `.map-shell__map`; it can move between pages. */
  holder: HTMLDivElement;
  styleKey: string;
  mounted: boolean;
  releaseTimer?: number;
}

/**
 * A single Mapbox instance is kept alive for a short grace period when a map
 * screen unmounts. Dispatch, live tracking and the trip board are one click
 * apart and all use MapShell; reusing the map avoids a new WebGL context, a
 * style re-download and the blank-map flash on every navigation.
 *
 * The holder is a module-owned element so React can remove the page's
 * `.map-shell__map` node without destroying the map inside it.
 */
export const MAP_REUSE_GRACE_MS = 30_000;
let sharedMapRecord: MapLifecycleRecord | null = null;

const releaseMapRecord = (record: MapLifecycleRecord): void => {
  if (record.releaseTimer !== undefined) {
    window.clearTimeout(record.releaseTimer);
    record.releaseTimer = undefined;
  }
  try {
    releaseMapboxContext(record.map);
    record.map.remove();
  } catch {
    // The context may already be lost; still detach the DOM node.
  }
  record.holder.remove();
  if (sharedMapRecord === record) sharedMapRecord = null;
};

const parkMapRecord = (record: MapLifecycleRecord, graceMs: number): void => {
  record.mounted = false;
  // Detach the holder entirely: the next map screen re-appends it before
  // resizing. A detached canvas keeps its WebGL context alive but is not part
  // of any screen, so "canvas count" checks on non-map pages stay at zero.
  record.holder.remove();
  record.releaseTimer = window.setTimeout(() => {
    record.releaseTimer = undefined;
    releaseMapRecord(record);
  }, Math.max(0, graceMs));
};

const takeParkedMapRecord = (
  styleKey: string,
): MapLifecycleRecord | null => {
  const record = sharedMapRecord;
  if (!record) return null;
  if (record.styleKey !== styleKey) {
    releaseMapRecord(record);
    return null;
  }
  // Another live map screen is using it; do not steal it.
  if (record.mounted && record.holder.isConnected) return null;
  if (record.releaseTimer !== undefined) {
    window.clearTimeout(record.releaseTimer);
    record.releaseTimer = undefined;
  }
  record.mounted = true;
  return record;
};

interface SharedMapInstanceOptions {
  mapElementRef: RefObject<HTMLDivElement>;
  isDark: boolean;
  mapReuseGraceMs: number;
}

/** Dựng hoặc dùng lại bản đồ Mapbox chung, theo dõi lúc tải xong, lỗi style và mất WebGL. */
export function useSharedMapInstance({
  isDark,
  mapElementRef,
  mapReuseGraceMs,
}: SharedMapInstanceOptions) {
  const { t } = useTranslation();
  const translateRef = useRef(t);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const loadedRef = useRef(false);
  const webglLostRef = useRef(false);
  const [loadedMap, setLoadedMap] = useState<mapboxgl.Map | null>(null);
  const [mapError, setMapError] = useState<string>();
  const [webglSupported] = useState(() => {
    try {
      return mapboxgl.supported();
    } catch {
      return false;
    }
  });

  const rawToken = env.mapboxAccessToken;
  const tokenValidation = useMemo(() => validateMapboxPublicToken(rawToken), [rawToken]);
  const styleUrl = isDark ? DARK_STYLE_URL : env.mapboxStyleUrl;

  useEffect(() => {
    translateRef.current = t;
  }, [t]);

  useEffect(() => {
    loadedRef.current = false;
    webglLostRef.current = false;

    if (!tokenValidation.valid || !tokenValidation.token) {
      return undefined;
    }
    const mapContainer = mapElementRef.current;
    if (!styleUrl || !mapContainer || !webglSupported) {
      return undefined;
    }

    let disposed = false;
    let map: mapboxgl.Map;
    let mapRecord: MapLifecycleRecord;
    let reusedMap = false;
    let canvas: HTMLCanvasElement;
    let webglReleaseTimer: number | undefined;
    const styleKey = `${styleUrl}::${tokenValidation.token}`;
    try {
      const parked = takeParkedMapRecord(styleKey);
      if (parked) {
        reusedMap = true;
        mapRecord = parked;
        map = parked.map;
        mapContainer.appendChild(mapRecord.holder);
        try {
          map.resize();
        } catch {
          // The map may still be restoring its WebGL context.
        }
      } else {
        const holder = document.createElement("div");
        holder.className = "map-shell__canvas-holder";
        holder.style.cssText = "position:relative;width:100%;height:100%;";
        mapContainer.appendChild(holder);
        map = new mapboxgl.Map({
          accessToken: tokenValidation.token,
          // Perf: no MSAA, no tile fade, no unnecessary world copies/cache.
          // These do not change map content, only how quickly it paints.
          antialias: false,
          attributionControl: false,
          center: DEFAULT_MAP_CENTER,
          collectResourceTiming: false,
          container: holder,
          fadeDuration: 0,
          language: "vi",
          maxTileCacheSize: 96,
          minZoom: MIN_MAP_ZOOM,
          refreshExpiredTiles: false,
          renderWorldCopies: false,
          style: styleUrl,
          zoom: DEFAULT_MAP_ZOOM,
        });
        mapRecord = { map, holder, styleKey, mounted: true };
        sharedMapRecord = mapRecord;
        map.addControl(new mapboxgl.AttributionControl({ compact: true }), "bottom-left");
        // Tên nơi trên bản đồ phải đọc được theo chiều đọc thường.
        map.dragRotate.disable();
        map.touchZoomRotate.disableRotation();
      }
      mapRef.current = map;
      canvas = map.getCanvas();
    } catch {
      logger.warn("[MapShell] Map initialization failed.");
      queueMicrotask(() => setMapError(translateRef.current("fleetMap.map.unavailable")));
      return undefined;
    }

    const handleLoad = () => {
      if (disposed || webglLostRef.current) return;
      loadedRef.current = true;
      setMapError(undefined);
      setLoadedMap(map);
    };
    const handleStyleLoad = () => {
      if (disposed) return;
      if (webglLostRef.current) return;
      try {
        if (!map.isStyleLoaded()) return;
        loadedRef.current = true;
        setMapError(undefined);
        setLoadedMap(map);
      } catch {
        // A style event may race with WebGL context loss; restoration will retry.
      }
    };
    // Bản đồ dùng lại có thể đang nạp dở lớp của màn trước, mà "load" và "style.load" thì không báo lần nữa.
    const handleIdle = () => {
      if (!loadedRef.current) handleStyleLoad();
    };
    const handleWebglContextLost = (event: Event) => {
      event.preventDefault();
      if (disposed) return;
      webglLostRef.current = true;
      logger.warn("[MapShell] WebGL context lost; map layers paused until restoration.");
      loadedRef.current = false;
      setLoadedMap(null);
      setMapError(translateRef.current("fleetMap.map.unavailable"));

      // If the context does not come back, release it and stop Mapbox from
      // retrying forever (Firefox can otherwise log context loss each frame and
      // keep the stale context counted against the browser limit).
      if (webglReleaseTimer !== undefined) window.clearTimeout(webglReleaseTimer);
      webglReleaseTimer = window.setTimeout(() => {
        if (disposed || !webglLostRef.current) return;
        logger.warn("[MapShell] WebGL context did not recover; releasing the map.");
        releaseMapboxContext(map);
        try {
          map.remove();
        } catch {
          // Already removed or lost.
        }
        releaseMapRecord(mapRecord);
      }, 8_000);
    };
    const handleWebglContextRestored = () => {
      if (disposed) return;
      if (webglReleaseTimer !== undefined) {
        window.clearTimeout(webglReleaseTimer);
        webglReleaseTimer = undefined;
      }
      webglLostRef.current = false;
      try {
        map.resize();
        handleStyleLoad();
      } catch {
        // The style.load event will re-enable map layers once Mapbox is ready.
      }
    };
    const handleError = (event: mapboxgl.ErrorEvent) => {
      if (!disposed && !loadedRef.current && event.error) {
        logger.warn("[MapShell] Map style failed to load.");
        setMapError(translateRef.current("fleetMap.map.unavailable"));
      }
    };
    // Shared icon set (registerMapIcons): loaded now if the style is ready and
    // again after every style switch, which drops runtime images.
    const uninstallMapIcons = installMapIcons(map, detectMapTheme, (error) => {
      logger.warn("[MapShell] Map icons could not be loaded.", error);
    });
    map.on("load", handleLoad);
    map.on("style.load", handleStyleLoad);
    map.on("idle", handleIdle);
    map.on("error", handleError);
    canvas.addEventListener("webglcontextlost", handleWebglContextLost, false);
    canvas.addEventListener("webglcontextrestored", handleWebglContextRestored, false);
    // A map reused after StrictMode's effect replay may have loaded already.
    try {
      if (reusedMap && map.isStyleLoaded()) handleStyleLoad();
    } catch {
      // Mapbox may still be restoring its WebGL context.
    }

    return () => {
      disposed = true;
      if (webglReleaseTimer !== undefined) window.clearTimeout(webglReleaseTimer);
      map.off("load", handleLoad);
      map.off("style.load", handleStyleLoad);
      map.off("idle", handleIdle);
      map.off("error", handleError);
      uninstallMapIcons();
      canvas.removeEventListener("webglcontextlost", handleWebglContextLost);
      canvas.removeEventListener("webglcontextrestored", handleWebglContextRestored);
      // Keep the map alive for a few seconds so the next TMS map screen can
      // adopt it. A non-shared map — or one whose WebGL context was lost — is
      // released immediately so a broken map is never handed to the next page.
      if (sharedMapRecord === mapRecord && !webglLostRef.current) {
        parkMapRecord(mapRecord, mapReuseGraceMs);
      } else {
        releaseMapRecord(mapRecord);
      }
      if (mapRef.current === map) mapRef.current = null;
      loadedRef.current = false;
      // Đổi sáng, tối thì bản đồ cũ bị bỏ; lớp vẽ phải rời nó trước khi bản đồ mới tải xong.
      setLoadedMap(null);
    };
  }, [mapElementRef, mapReuseGraceMs, styleUrl, tokenValidation.reason, tokenValidation.token, tokenValidation.valid, webglSupported]);

  const fallbackMessage = mapError ?? (
    !tokenValidation.valid || !tokenValidation.token
      ? tokenValidation.reason === "missing"
        ? t("fleetMap.map.noToken")
        : t("fleetMap.map.unavailable")
      : !styleUrl || !webglSupported
        ? t("fleetMap.map.unavailable")
        : undefined
  );

  return { loadedMap, fallbackMessage };
}
