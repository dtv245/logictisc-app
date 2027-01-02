/** Tuyến của các xe: phần đã đi màu xám, phần còn phải đi màu xanh. */
import type { GeoJSONSource, Map as MapboxMap } from "mapbox-gl";
import { useEffect, useMemo } from "react";

import { useMap } from "@/components/map/MapContext";
import { safelyGetSource, safelyRemoveLayer, safelyRemoveSource } from "@/components/map/mapStyleSafety";
import { MAP_ICON_HALO, MAP_ROUTE_COLOR, MAP_ROUTE_DONE_COLOR } from "@/lib/mapbox/mapIcons";
import { detectMapTheme } from "@/lib/mapbox/registerMapIcons";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";

export interface FleetRouteLine {
  done: MapboxLngLat[];
  /** Nhiều tuyến cùng hiện thì phần đã đi vẽ nhạt để không lấn dấu xe. */
  isFaded: boolean;
  /** Đang đổi sang tuyến khác thì cả tuyến cũ mờ đi. */
  isReplaced?: boolean;
  remaining: MapboxLngLat[];
}

const SOURCE_ID = "fleet-routes";
const CASING_LAYER_ID = "fleet-route-casing";
const DONE_LAYER_ID = "fleet-route-done";
const REMAINING_LAYER_ID = "fleet-route-remaining";

const isPart = (part: "done" | "remaining") => ["==", ["get", "part"], part] as ["==", unknown, string];

const opacityOf = (part: "done" | "remaining", isFaded: boolean, isReplaced: boolean): number => {
  if (isReplaced && part === "remaining") return 0.35;
  return isFaded && part === "done" ? 0.5 : 1;
};

const toFeatures = (lines: readonly FleetRouteLine[]) => ({
  type: "FeatureCollection" as const,
  features: lines.flatMap(({ done, isFaded, isReplaced, remaining }) =>
    ([["done", done], ["remaining", remaining]] as const)
      .filter(([, coordinates]) => coordinates.length > 1)
      .map(([part, coordinates]) => ({
        type: "Feature" as const,
        geometry: { type: "LineString" as const, coordinates },
        properties: { opacity: opacityOf(part, isFaded, isReplaced === true), part },
      }))),
});

const draw = (map: MapboxMap, lines: readonly FleetRouteLine[]) => {
  const data = toFeatures(lines);
  const source = safelyGetSource<GeoJSONSource>(map, SOURCE_ID);
  if (source) {
    source.setData(data);
    return;
  }
  const layout = { "line-cap": "round", "line-join": "round" } as const;
  map.addSource(SOURCE_ID, { type: "geojson", data });
  map.addLayer({
    id: CASING_LAYER_ID,
    layout,
    paint: { "line-color": MAP_ICON_HALO[detectMapTheme(map)], "line-opacity": 0.9, "line-width": 8 },
    source: SOURCE_ID,
    type: "line",
  });
  map.addLayer({
    filter: isPart("done"),
    id: DONE_LAYER_ID,
    layout,
    paint: { "line-color": MAP_ROUTE_DONE_COLOR, "line-opacity": ["get", "opacity"], "line-width": 4 },
    source: SOURCE_ID,
    type: "line",
  });
  map.addLayer({
    filter: isPart("remaining"),
    id: REMAINING_LAYER_ID,
    layout,
    paint: { "line-color": MAP_ROUTE_COLOR, "line-opacity": ["get", "opacity"], "line-width": 4 },
    source: SOURCE_ID,
    type: "line",
  });
};

export const FleetRouteLayer = ({ lines }: { lines: readonly FleetRouteLine[] }) => {
  const map = useMap();
  const key = useMemo(() => JSON.stringify(lines), [lines]);

  useEffect(() => {
    const install = () => {
      try {
        if (map.getStyle()) draw(map, JSON.parse(key) as FleetRouteLine[]);
      } catch {
        // Kiểu bản đồ đang tải lại; sự kiện style.load sẽ vẽ lại.
      }
    };
    map.on("style.load", install);
    install();
    return () => {
      map.off("style.load", install);
    };
  }, [key, map]);

  useEffect(
    () => () => {
      [REMAINING_LAYER_ID, DONE_LAYER_ID, CASING_LAYER_ID].forEach((id) => safelyRemoveLayer(map, id));
      safelyRemoveSource(map, SOURCE_ID);
    },
    [map],
  );

  return null;
};
