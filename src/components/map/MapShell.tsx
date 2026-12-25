import { Button, Drawer, Grid } from "antd";
import { ChevronDown, ChevronUp, MapPin, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { MapContext, MapInsetsContext, NO_MAP_INSETS, type MapInsets } from "@/components/map/MapContext";
import { MAP_REUSE_GRACE_MS, useSharedMapInstance } from "@/components/map/useSharedMapInstance";
import "mapbox-gl/dist/mapbox-gl.css";
import "./MapShell.css";

const MOBILE_DRAWER_WIDTH = 380;
const EMPTY_PADDING = { top: 16, right: 16, bottom: 16, left: 16 };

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
  const screens = Grid.useBreakpoint();
  const isNarrow = !screens.xl;
  const containerRef = useRef<HTMLDivElement>(null);
  const mapElementRef = useRef<HTMLDivElement>(null);
  const topPanelRef = useRef<HTMLDivElement>(null);
  const leftPanelRef = useRef<HTMLElement>(null);
  const rightPanelRef = useRef<HTMLElement>(null);
  const bottomPanelRef = useRef<HTMLElement>(null);
  const lastPaddingRef = useRef<string>("");
  const [insets, setInsets] = useState<MapInsets>(NO_MAP_INSETS);
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>(null);
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [bottomCollapsed, setBottomCollapsed] = useState(false);
  const { loadedMap, fallbackMessage } = useSharedMapInstance({
    mapElementRef,
    lastPaddingRef,
    mapReuseGraceMs,
  });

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
