import type { GeoJSONSource } from "mapbox-gl";
import { useEffect, useMemo, useRef } from "react";

import type { DispatchMapLayersProps } from "@/components/map/dispatchMapLayers.types";
import {
  addDispatchLayers,
  buildRouteCollection,
  buildStopCollection,
  layerIds,
} from "@/components/map/dispatchRouteLayers";
import { useMap } from "@/components/map/MapContext";
import {
  safelyGetLayer,
  safelyGetSource,
  safelyRemoveImage,
  safelyRemoveLayer,
  safelyRemoveSource,
} from "@/components/map/mapStyleSafety";
import { useDispatchMapInteractions } from "@/components/map/useDispatchMapInteractions";
import { logger } from "@/lib/logger";

/** Thêm lớp tuyến đường khi bản đồ sẵn sàng, cập nhật khi dữ liệu đổi và gỡ khi rời màn. */
export function useDispatchMapSources({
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
