/** Tuyến tím theo thứ tự điểm dừng đang được đề xuất; lúc áp dụng thì vẽ dần từ xe tới điểm cuối. */
import type { GeoJSONSource, Map as MapboxMap } from "mapbox-gl";
import { useEffect, useMemo } from "react";

import { useMap } from "@/components/map/MapContext";
import { safelyGetSource, safelyRemoveLayer, safelyRemoveSource } from "@/components/map/mapStyleSafety";
import { MAP_ICON_HALO, MAP_ROUTE_PROPOSED_COLOR, ROUTE_DRAW_MS } from "@/lib/mapbox/mapIcons";
import { detectMapTheme } from "@/lib/mapbox/registerMapIcons";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";

const SOURCE_ID = "proposed-route";
const LAYERS = ["proposed-route-casing", "proposed-route-line"] as const;

/** Mapbox giấu đoạn từ `drawn` tới hết tuyến. */
const showUpTo = (map: MapboxMap, drawn: number) => {
  LAYERS.forEach((id) => map.setPaintProperty(id, "line-trim-offset", drawn >= 1 ? [0, 0] : [drawn, 1]));
};

const install = (map: MapboxMap, coordinates: MapboxLngLat[]) => {
  const data = { geometry: { coordinates, type: "LineString" as const }, properties: {}, type: "Feature" as const };
  const source = safelyGetSource<GeoJSONSource>(map, SOURCE_ID);
  if (source) {
    source.setData(data);
    return;
  }
  const theme = detectMapTheme(map);
  // `line-trim-offset` chỉ chạy khi nguồn có bật `lineMetrics`.
  map.addSource(SOURCE_ID, { data, lineMetrics: true, type: "geojson" });
  LAYERS.forEach((id, index) =>
    map.addLayer({
      id,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: index === 0
        ? { "line-color": MAP_ICON_HALO[theme], "line-width": 8 }
        : { "line-color": MAP_ROUTE_PROPOSED_COLOR[theme], "line-width": 4 },
      source: SOURCE_ID,
      type: "line",
    }));
};

interface ProposedRouteLayerProps {
  isDrawing: boolean;
  line: MapboxLngLat[];
}

export const ProposedRouteLayer = ({ isDrawing, line }: ProposedRouteLayerProps) => {
  const map = useMap();
  const key = useMemo(() => JSON.stringify(line), [line]);

  useEffect(() => {
    const draw = () => {
      try {
        if (map.getStyle()) install(map, JSON.parse(key) as MapboxLngLat[]);
      } catch {
        // Kiểu bản đồ đang tải lại; sự kiện style.load sẽ vẽ lại.
      }
    };
    map.on("style.load", draw);
    draw();
    return () => {
      map.off("style.load", draw);
    };
  }, [key, map]);

  useEffect(() => {
    if (!isDrawing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    let frame = 0;
    let start: number | undefined;
    const step = (now: number) => {
      start ??= now;
      const drawn = Math.min(1, (now - start) / ROUTE_DRAW_MS);
      try {
        showUpTo(map, drawn);
      } catch {
        return;
      }
      if (drawn < 1) frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frame);
      try {
        showUpTo(map, 1);
      } catch {
        // Lớp vẽ đã được gỡ cùng bản đồ.
      }
    };
  }, [isDrawing, map]);

  useEffect(
    () => () => {
      [...LAYERS].reverse().forEach((id) => safelyRemoveLayer(map, id));
      safelyRemoveSource(map, SOURCE_ID);
    },
    [map],
  );

  return null;
};
