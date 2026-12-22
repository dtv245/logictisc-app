import mapboxgl, { type GeoJSONSource, type Map as MapboxMap, type MapLayerMouseEvent } from "mapbox-gl";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { useMap } from "@/components/map/MapContext";
import { safelyGetSource, safelyRemoveLayer, safelyRemoveSource } from "@/components/map/mapStyleSafety";
import { logger } from "@/lib/logger";
import { stopPopupOffset } from "@/lib/mapbox/dispatchMapMarkers";
import { detectMapTheme, placeIconLayer } from "@/lib/mapbox/registerMapIcons";
import { buildTerminalFeatureCollection, buildTerminalPopupHtml } from "@/components/map/terminalLayer.utils";
import { type LocatedTerminal, useMapTerminals } from "@/hooks/tms-flow/useMapTerminals";

const TERMINAL_SOURCE_ID = "terminals";
const TERMINAL_LAYER_ID = "terminal-places";
const TERMINAL_TEXT_FONT = ["DIN Offc Pro Medium", "Arial Unicode MS Bold"];
/**
 * Overlay layers that must stay above the terminal icons. A terminal layer
 * re-added after a style reload is inserted below the first one present.
 */
const OVERLAY_LAYER_PREFIXES = ["dispatch-", "trip-", "vehicle-"];

function firstOverlayLayerId(map: MapboxMap): string | undefined {
  return map
    .getStyle()
    .layers?.find((layer) => OVERLAY_LAYER_PREFIXES.some((prefix) => layer.id.startsWith(prefix)))?.id;
}

function addTerminalLayer(map: MapboxMap, terminals: readonly LocatedTerminal[]) {
  const data = buildTerminalFeatureCollection(terminals) as never;
  const source = safelyGetSource<GeoJSONSource>(map, TERMINAL_SOURCE_ID);
  if (source) {
    source.setData(data);
  } else {
    map.addSource(TERMINAL_SOURCE_ID, { type: "geojson", data });
  }
  if (map.getLayer(TERMINAL_LAYER_ID)) return;

  const standardStyle = map.getStyle().name?.toLowerCase().includes("standard") ?? false;
  const layer = placeIconLayer(TERMINAL_LAYER_ID, TERMINAL_SOURCE_ID, detectMapTheme(map));
  map.addLayer(
    {
      ...layer,
      ...(standardStyle ? { slot: "top" as const } : {}),
      layout: {
        ...layer.layout,
        // A terminal is a fixed place the dispatcher needs to see at every zoom.
        "icon-allow-overlap": true,
        "text-font": TERMINAL_TEXT_FONT,
      },
    },
    firstOverlayLayerId(map),
  );
}

/**
 * Terminals (kho, cảng, ga…) as POI-style icons at the coordinates entered on
 * the terminal form. Clicking one opens its name, code, address and hours.
 */
export function TerminalLayer({ terminals }: { terminals: readonly LocatedTerminal[] }) {
  const map = useMap();
  const { t } = useTranslation();
  const terminalsRef = useRef(terminals);
  const labelsRef = useRef({ t });

  useEffect(() => {
    terminalsRef.current = terminals;
    labelsRef.current = { t };
  }, [t, terminals]);

  useEffect(() => {
    let disposed = false;
    let popup: mapboxgl.Popup | null = null;
    const install = () => {
      if (disposed) return;
      try {
        if (!map.getStyle()) return;
        addTerminalLayer(map, terminalsRef.current);
      } catch {
        logger.warn("[TerminalLayer] Terminal layer could not be added to the current map style.");
      }
    };
    const handleClick = (event: MapLayerMouseEvent) => {
      const id: unknown = event.features?.[0]?.properties?.id;
      const terminal = terminalsRef.current.find((item) => item.id === id);
      if (!terminal || typeof mapboxgl?.Popup !== "function") return;
      const translate = labelsRef.current.t;
      try {
        popup?.remove();
        popup = new mapboxgl.Popup({ offset: stopPopupOffset(), closeButton: true })
          .setLngLat([terminal.longitude, terminal.latitude])
          .setHTML(
            buildTerminalPopupHtml(terminal, {
              type: translate(`forms.options.${terminal.type}`, { defaultValue: terminal.type }),
              workingHours: translate("tmsDispatch.map.terminalWorkingHours"),
            }),
          )
          .addTo(map);
      } catch {
        // A click can race with a lost WebGL context.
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

    map.on("style.load", install);
    map.on("load", install);
    map.on("click", TERMINAL_LAYER_ID, handleClick);
    map.on("mouseenter", TERMINAL_LAYER_ID, pointer);
    map.on("mouseleave", TERMINAL_LAYER_ID, reset);
    install();
    return () => {
      disposed = true;
      try {
        popup?.remove();
        map.off("style.load", install);
        map.off("load", install);
        map.off("click", TERMINAL_LAYER_ID, handleClick);
        map.off("mouseenter", TERMINAL_LAYER_ID, pointer);
        map.off("mouseleave", TERMINAL_LAYER_ID, reset);
      } catch {
        // The map may already be disposing after a WebGL context loss.
      }
      safelyRemoveLayer(map, TERMINAL_LAYER_ID);
      safelyRemoveSource(map, TERMINAL_SOURCE_ID);
    };
  }, [map]);

  useEffect(() => {
    try {
      if (!map.getStyle()) return;
      addTerminalLayer(map, terminals);
    } catch {
      // Retried by the next style.load event.
    }
  }, [map, terminals]);

  return null;
}

/**
 * Terminal markers of the tenant, fetched when the map is shown. Rendered as a
 * map child, so the request only starts once the map has loaded.
 */
export function MapTerminals() {
  const terminals = useMapTerminals();
  return <TerminalLayer terminals={terminals} />;
}
