import type { Map as MapboxMap } from "mapbox-gl";
import { createContext, useContext } from "react";

export const MapContext = createContext<MapboxMap | null>(null);

export function useMap(): MapboxMap {
  const map = useContext(MapContext);
  if (!map) {
    throw new Error("useMap must be used inside a loaded MapShell.");
  }
  return map;
}

/** Pixels each open MapShell panel covers on that side of the map (0 when closed or absent). */
export interface MapInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export const NO_MAP_INSETS: MapInsets = { top: 0, right: 0, bottom: 0, left: 0 };

export const MapInsetsContext = createContext<MapInsets>(NO_MAP_INSETS);

/** Panel sizes measured by MapShell, for camera moves that must not hide targets under a panel. */
export function useMapInsets(): MapInsets {
  return useContext(MapInsetsContext);
}
