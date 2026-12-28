/** Khung bản đồ Mapbox: dựng hoặc dùng lại bản đồ chung; không hiện được bản đồ thì nói lý do. */
import { theme } from "antd";
import { MapPin } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

import { MapContext } from "@/components/map/MapContext";
import { MAP_REUSE_GRACE_MS, useSharedMapInstance } from "@/components/map/useSharedMapInstance";
import { isDarkTheme } from "@/utils/status/statusPalette";
import "mapbox-gl/dist/mapbox-gl.css";
import "./MapShell.css";

interface MapShellProps {
  /** Lớp vẽ trên bản đồ, chỉ dựng khi bản đồ đã tải xong. */
  children?: ReactNode;
  /** Hiện dưới câu báo khi không có bản đồ. */
  fallback?: ReactNode;
  /** Bản đồ rời màn còn được giữ lại chừng này để màn sau dùng tiếp. */
  mapReuseGraceMs?: number;
  /** Thẻ nằm đè lên bản đồ, vẫn hiện khi bản đồ hỏng. */
  overlay?: ReactNode;
  testId?: string;
}

export function MapShell({
  children,
  fallback,
  mapReuseGraceMs = MAP_REUSE_GRACE_MS,
  overlay,
  testId = "map-shell",
}: MapShellProps) {
  const { token } = theme.useToken();
  const mapElementRef = useRef<HTMLDivElement>(null);
  const { fallbackMessage, loadedMap } = useSharedMapInstance({
    isDark: isDarkTheme(token),
    mapElementRef,
    mapReuseGraceMs,
  });

  useEffect(() => {
    const element = mapElementRef.current;
    if (!loadedMap || !element || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => {
      try {
        loadedMap.resize();
      } catch {
        // Bản đồ có thể đang khôi phục WebGL.
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [loadedMap]);

  return (
    <div className={overlay ? "map-shell map-shell--overlay" : "map-shell"} data-testid={testId}>
      <div className="map-shell__map" ref={mapElementRef} />
      {fallbackMessage ? (
        <div className="map-shell__fallback" role="status">
          <MapPin aria-hidden="true" size={28} />
          <p>{fallbackMessage}</p>
          {fallback}
        </div>
      ) : null}
      {loadedMap && !fallbackMessage ? <MapContext.Provider value={loadedMap}>{children}</MapContext.Provider> : null}
      {overlay ? <div className="map-shell__overlay">{overlay}</div> : null}
    </div>
  );
}
