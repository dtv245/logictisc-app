import { Button, Drawer, Grid } from "antd";
import { ChevronDown, ChevronUp, MapPin, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen } from "lucide-react";
import mapboxgl from "mapbox-gl";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { releaseMapboxContext } from "@/lib/mapbox/mapboxContext";
import { validateMapboxPublicToken } from "@/utils/tms-flow/mapbox";

import { MapContext, MapInsetsContext, NO_MAP_INSETS, type MapInsets } from "@/components/map/MapContext";
import "mapbox-gl/dist/mapbox-gl.css";
import "./MapShell.css";
import { logger } from "@/lib/logger";
import { env } from "@/config/env";
import { detectMapTheme, installMapIcons } from "@/lib/mapbox/registerMapIcons";

const DEFAULT_MAP_CENTER: [number, number] = [106.660172, 10.762622];
const DEFAULT_MAP_ZOOM = 4;
const MOBILE_DRAWER_WIDTH = 380;
const EMPTY_PADDING = { top: 16, right: 16, bottom: 16, left: 16 };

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
const MAP_REUSE_GRACE_MS = 30_000;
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

export interface MapShellProps {
  testId?: string;
  fallbackContent?: ReactNode;
  top?: ReactNode;
  left?: ReactNode;
  right?: ReactNode;
  bottom?: ReactNode;
  leftTitle?: string;
  rightTitle?: string;
  bottomTitle?: string;
  /** Test/embedding hook: how long a detached map may be reused. */
  mapReuseGraceMs?: number;
  children?: ReactNode;
}

type MobilePanel = "left" | "right" | null;

export function MapShell({
  testId,
  fallbackContent,
  top,
  left,
  right,
  bottom,
  leftTitle,
  rightTitle,
  bottomTitle,
  mapReuseGraceMs = MAP_REUSE_GRACE_MS,
  children,
}: MapShellProps) {
  const { t } = useTranslation();
  const translateRef = useRef(t);
  const screens = Grid.useBreakpoint();
  const isNarrow = !screens.xl;
  const containerRef = useRef<HTMLDivElement>(null);
  const mapElementRef = useRef<HTMLDivElement>(null);
  const topPanelRef = useRef<HTMLDivElement>(null);
  const leftPanelRef = useRef<HTMLElement>(null);
  const rightPanelRef = useRef<HTMLElement>(null);
  const bottomPanelRef = useRef<HTMLElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const loadedRef = useRef(false);
  const webglLostRef = useRef(false);
  const lastPaddingRef = useRef<string>("");
  const [loadedMap, setLoadedMap] = useState<mapboxgl.Map | null>(null);
  const [insets, setInsets] = useState<MapInsets>(NO_MAP_INSETS);
  const [mapError, setMapError] = useState<string>();
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>(null);
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [bottomCollapsed, setBottomCollapsed] = useState(false);
  const [webglSupported] = useState(() => {
    try {
      return mapboxgl.supported();
    } catch {
      return false;
    }
  });

  const rawToken = env.mapboxAccessToken;
  const tokenValidation = useMemo(() => validateMapboxPublicToken(rawToken), [rawToken]);
  const styleUrl = env.mapboxStyleUrl;

  useEffect(() => {
    translateRef.current = t;
  }, [t]);

  useEffect(() => {
    loadedRef.current = false;
    webglLostRef.current = false;
    lastPaddingRef.current = "";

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
          center: DEFAULT_MAP_CENTER,
          collectResourceTiming: false,
          container: holder,
          fadeDuration: 0,
          maxTileCacheSize: 96,
          minZoom: DEFAULT_MAP_ZOOM,
          pitch: 45,
          refreshExpiredTiles: false,
          renderWorldCopies: false,
          style: styleUrl,
          zoom: DEFAULT_MAP_ZOOM,
        });
        mapRecord = { map, holder, styleKey, mounted: true };
        sharedMapRecord = mapRecord;
        map.addControl(new mapboxgl.NavigationControl(), "bottom-right");
      }
      mapRef.current = map;
      canvas = map.getCanvas();
    } catch {
      logger.warn("[MapShell] Map initialization failed.");
      queueMicrotask(() => setMapError(translateRef.current("tmsDashboard.mapUnavailable")));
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
    const handleWebglContextLost = (event: Event) => {
      event.preventDefault();
      if (disposed) return;
      webglLostRef.current = true;
      logger.warn("[MapShell] WebGL context lost; map layers paused until restoration.");
      loadedRef.current = false;
      setLoadedMap(null);
      setMapError(translateRef.current("tmsDashboard.mapUnavailable"));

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
        setMapError(translateRef.current("tmsDashboard.mapUnavailable"));
      }
    };
    // Shared icon set (registerMapIcons): loaded now if the style is ready and
    // again after every style switch, which drops runtime images.
    const uninstallMapIcons = installMapIcons(map, detectMapTheme, (error) => {
      logger.warn("[MapShell] Map icons could not be loaded.", error);
    });
    map.on("load", handleLoad);
    map.on("style.load", handleStyleLoad);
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
    };
  }, [mapReuseGraceMs, styleUrl, tokenValidation.reason, tokenValidation.token, tokenValidation.valid, webglSupported]);

  useEffect(() => {
    const map = loadedMap;
    const container = containerRef.current;
    if (!map || !container) return undefined;

    let frame = 0;
    const updateLayout = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        try {
          map.resize();
        } catch {
          return;
        }
        const drawerWidth = Math.min(window.innerWidth * 0.9, MOBILE_DRAWER_WIDTH);
        const leftWidth = isNarrow
          ? mobilePanel === "left" ? drawerWidth : 0
          : left && !leftCollapsed ? leftPanelRef.current?.getBoundingClientRect().width ?? 0 : 0;
        const rightWidth = isNarrow
          ? mobilePanel === "right" ? drawerWidth : 0
          : right && !rightCollapsed ? rightPanelRef.current?.getBoundingClientRect().width ?? 0 : 0;
        const topHeight = topPanelRef.current?.getBoundingClientRect().height ?? 0;
        const bottomHeight = bottom && !bottomCollapsed
          ? bottomPanelRef.current?.getBoundingClientRect().height ?? 0
          : 0;
        const padding = {
          top: topHeight + EMPTY_PADDING.top,
          right: rightWidth + EMPTY_PADDING.right,
          bottom: bottomHeight + EMPTY_PADDING.bottom,
          left: leftWidth + EMPTY_PADDING.left,
        };
        // Overlays rendered by map-layer children (status banner, legend) live
        // outside this component; publish the measured top height so they can
        // sit below a wrapped context bar on narrow screens.
        container.style.setProperty(
          "--map-shell-top-height",
          `${Math.round(topHeight)}px`,
        );
        const key = `${padding.top}:${padding.right}:${padding.bottom}:${padding.left}`;
        if (key !== lastPaddingRef.current) {
          lastPaddingRef.current = key;
          setInsets({
            top: Math.round(topHeight),
            right: Math.round(rightWidth),
            bottom: Math.round(bottomHeight),
            left: Math.round(leftWidth),
          });
          try {
            map.easeTo({ padding, duration: 220 });
          } catch {
            // Context restoration will trigger another layout update.
          }
        }
      });
    };

    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(updateLayout);
    [container, topPanelRef.current, leftPanelRef.current, rightPanelRef.current, bottomPanelRef.current]
      .filter((element): element is HTMLElement => element !== null)
      .forEach((element) => observer?.observe(element));
    window.addEventListener("resize", updateLayout);
    updateLayout();

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", updateLayout);
    };
  }, [bottom, bottomCollapsed, isNarrow, left, leftCollapsed, loadedMap, mobilePanel, right, rightCollapsed, top]);

  const fallbackMessage = mapError ?? (
    !tokenValidation.valid || !tokenValidation.token
      ? tokenValidation.reason === "missing"
        ? t("tmsDashboard.mapTokenMissing")
        : t("tmsDashboard.mapUnavailable")
      : !styleUrl || !webglSupported
        ? t("tmsDashboard.mapUnavailable")
        : undefined
  );
  const hasError = Boolean(fallbackMessage);
  const mapContent = loadedMap && !hasError ? (
    <MapContext.Provider value={loadedMap}>
      <MapInsetsContext.Provider value={insets}>{children}</MapInsetsContext.Provider>
    </MapContext.Provider>
  ) : null;

  return (
    <div className="map-shell" data-testid={testId ?? "map-shell"} ref={containerRef}>
      <div aria-hidden="true" className="map-shell__map" ref={mapElementRef} />
      {hasError ? (
        <div className="map-shell__fallback" role="status">
          <MapPin aria-hidden="true" className="map-shell__fallback-icon" size={28} />
          <p>{fallbackMessage}</p>
          {fallbackContent}
        </div>
      ) : null}
      {mapContent}

      <div className="map-shell__overlay" data-testid="map-shell-overlay">
        <div className="map-shell__top" ref={topPanelRef}>
          <div className="map-shell__top-content">{top}</div>
          {isNarrow && (left || right) ? (
            <div className="map-shell__mobile-controls">
              {left ? (
                <Button
                  aria-label={leftTitle}
                  icon={<PanelLeftOpen aria-hidden="true" size={18} />}
                  onClick={() => setMobilePanel("left")}
                  title={leftTitle}
                />
              ) : null}
              {right ? (
                <Button
                  aria-label={rightTitle}
                  icon={<PanelRightOpen aria-hidden="true" size={18} />}
                  onClick={() => setMobilePanel("right")}
                  title={rightTitle}
                />
              ) : null}
            </div>
          ) : null}
        </div>

        {!isNarrow && left && !leftCollapsed ? (
          <aside className="map-shell__panel map-shell__panel--left" ref={leftPanelRef}>
            <Button
              aria-label={leftTitle}
              className="map-shell__collapse map-shell__collapse--left"
              icon={<PanelLeftClose aria-hidden="true" size={16} />}
              onClick={() => setLeftCollapsed(true)}
              title={leftTitle}
            />
            {left}
          </aside>
        ) : null}
        {!isNarrow && left && leftCollapsed ? (
          <Button
            aria-label={leftTitle}
            className="map-shell__reopen map-shell__reopen--left"
            icon={<PanelLeftOpen aria-hidden="true" size={16} />}
            onClick={() => setLeftCollapsed(false)}
            title={leftTitle}
          />
        ) : null}

        {!isNarrow && right && !rightCollapsed ? (
          <aside className="map-shell__panel map-shell__panel--right" ref={rightPanelRef}>
            <Button
              aria-label={rightTitle}
              className="map-shell__collapse map-shell__collapse--right"
              icon={<PanelRightClose aria-hidden="true" size={16} />}
              onClick={() => setRightCollapsed(true)}
              title={rightTitle}
            />
            {right}
          </aside>
        ) : null}
        {!isNarrow && right && rightCollapsed ? (
          <Button
            aria-label={rightTitle}
            className="map-shell__reopen map-shell__reopen--right"
            icon={<PanelRightOpen aria-hidden="true" size={16} />}
            onClick={() => setRightCollapsed(false)}
            title={rightTitle}
          />
        ) : null}

        {bottom ? (
          <div
            className={`map-shell__bottom${bottomCollapsed ? " is-collapsed" : ""}${!isNarrow && left && !leftCollapsed ? " has-left" : ""}${!isNarrow && right && !rightCollapsed ? " has-right" : ""}`}
          >
            <Button
              aria-label={bottomTitle}
              className="map-shell__bottom-toggle"
              icon={bottomCollapsed ? <ChevronUp aria-hidden="true" size={16} /> : <ChevronDown aria-hidden="true" size={16} />}
              onClick={() => setBottomCollapsed((value) => !value)}
              title={bottomTitle}
            />
            {!bottomCollapsed ? (
              <aside className="map-shell__panel map-shell__panel--bottom" ref={bottomPanelRef}>
                {bottom}
              </aside>
            ) : null}
          </div>
        ) : null}
      </div>

      <Drawer
        className="map-shell__drawer"
        onClose={() => setMobilePanel(null)}
        open={mobilePanel === "left"}
        placement="left"
        title={leftTitle}
        width={MOBILE_DRAWER_WIDTH}
      >
        {left}
      </Drawer>
      <Drawer
        className="map-shell__drawer"
        onClose={() => setMobilePanel(null)}
        open={mobilePanel === "right"}
        placement="right"
        title={rightTitle}
        width={MOBILE_DRAWER_WIDTH}
      >
        {right}
      </Drawer>
    </div>
  );
}
