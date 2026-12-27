import type { Map as MapboxMap } from "mapbox-gl";

export function safelyGetSource<T = unknown>(map: MapboxMap, id: string): T | undefined {
  try {
    return map.getSource(id) as T | undefined;
  } catch {
    return undefined;
  }
}

export function safelyRemoveLayer(map: MapboxMap, id: string): void {
  try {
    if (map.getLayer(id)) map.removeLayer(id);
  } catch {
    // Style reload/context loss already detached the layer; cleanup is best effort.
  }
}

export function safelyRemoveSource(map: MapboxMap, id: string): void {
  try {
    if (map.getSource(id)) map.removeSource(id);
  } catch {
    // Style reload/context loss already detached the source; cleanup is best effort.
  }
}
