import mapboxgl, { type Map as MapboxMap, type MapLayerMouseEvent, type MapMouseEvent } from "mapbox-gl";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { ROUTE_FEATURE_ID, type DispatchLayerIds } from "@/components/map/dispatchRouteLayers";
import { safelyGetLayer, safelyGetSource } from "@/components/map/mapStyleSafety";
import { buildStopPopupHtml, stopPopupOffset } from "@/lib/mapbox/dispatchMapMarkers";
import type { DispatchMapStopInfo } from "@/types/tms-flow/mapbox.types";
import type { DispatchLoadStopSource } from "@/utils/tms-flow/mapboxLoadStops";
import { extractLoadStopInfo } from "@/utils/tms-flow/mapboxLoadStops";

/**
 * Clicking a stop pin opens its pickup / delivery details; clicking the route highlights it, and
 * clicking anywhere else clears the highlight. Handlers are bound to layer ids, so they survive
 * a style reload (the layers are re-added under the same ids).
 */
export function useDispatchMapInteractions(
  map: MapboxMap,
  ids: DispatchLayerIds,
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
