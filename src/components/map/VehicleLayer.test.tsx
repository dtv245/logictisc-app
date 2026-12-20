import type { Map as MapboxMap } from "mapbox-gl";
import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const markerInstances: Array<{
  element: HTMLElement;
  lngLat: [number, number];
  map: unknown;
  remove: ReturnType<typeof vi.fn>;
  setLngLat: (coords: [number, number]) => unknown;
  addTo: (map: unknown) => unknown;
  getElement: () => HTMLElement;
}> = [];

const popupInstances: Array<{ content: HTMLElement | null; open: boolean; remove: ReturnType<typeof vi.fn> }> = [];

vi.mock("mapbox-gl", async (importOriginal) => {
  const actual = await importOriginal<typeof import("mapbox-gl")>();
  class MockMarker {
    element: HTMLElement;
    lngLat: [number, number] = [0, 0];
    map: unknown = null;
    remove = vi.fn();
    constructor(options: { element: HTMLElement }) {
      this.element = options.element;
      markerInstances.push(this);
    }
    setLngLat(lngLat: [number, number]) {
      this.lngLat = lngLat;
      return this;
    }
    addTo(map: unknown) {
      this.map = map;
      return this;
    }
    getElement() {
      return this.element;
    }
  }
  class MockPopup {
    content: HTMLElement | null = null;
    open = false;
    remove = vi.fn(() => {
      this.open = false;
      return this;
    });
    constructor() {
      popupInstances.push(this);
    }
    setLngLat() {
      return this;
    }
    setDOMContent(content: HTMLElement) {
      this.content = content;
      return this;
    }
    addTo() {
      this.open = true;
      return this;
    }
    isOpen() {
      return this.open;
    }
  }
  return {
    ...actual,
    default: {
      ...actual,
      Marker: MockMarker,
      Popup: MockPopup,
    },
    Marker: MockMarker,
    Popup: MockPopup,
  };
});

import { MapContext } from "@/components/map/MapContext";
import { VehicleLayer } from "@/components/map/VehicleLayer";
import { buildVehicleFeatureCollection } from "@/components/map/vehicleLayer.utils";
import type { VehicleLayerItem } from "@/components/map/vehicleLayer.types";

function createVehicle(id: string, lng: number, lat: number): VehicleLayerItem {
  return { id, lng, lat, bearing: 90, status: "unknown", label: id };
}

function createMockMap() {
  const sources = new Map<string, { setData: ReturnType<typeof vi.fn>; getClusterExpansionZoom: ReturnType<typeof vi.fn> }>();
  const layers = new Map<string, Record<string, unknown>>();
  const images = new Set<string>();
  const handlers = new Map<string, (...args: never[]) => void>();
  let styleUnavailable = false;
  const sourceSetData = vi.fn();
  const zoomToCluster = vi.fn((_id: number, callback: (error: null, zoom: number) => void) => callback(null, 7));

  const map = {
    isStyleLoaded: () => true,
    getStyle: () => ({ name: "Mapbox Standard" }),
    hasImage: (id: string) => images.has(id),
    addImage: (id: string) => images.add(id),
    removeImage: (id: string) => images.delete(id),
    addSource: (id: string) => sources.set(id, { setData: sourceSetData, getClusterExpansionZoom: zoomToCluster }),
    getSource: (id: string) => sources.get(id),
    removeSource: (id: string) => sources.delete(id),
    addLayer: (layer: Record<string, unknown>) => layers.set(String(layer.id), layer),
    getLayer: (id: string) => {
      if (styleUnavailable) throw new Error("Map style is unavailable");
      return layers.get(id);
    },
    removeLayer: (id: string) => layers.delete(id),
    setLayerZoomRange: vi.fn(),
    on: (event: string, layer: string | ((...args: never[]) => void), callback?: (...args: never[]) => void) => {
      const key = typeof layer === "string" ? `${event}:${layer}` : event;
      handlers.set(key, callback ?? layer as (...args: never[]) => void);
    },
    off: (event: string, layerOrHandler: string | ((...args: never[]) => void), callback?: (...args: never[]) => void) => {
      const key = typeof layerOrHandler === "string" ? `${event}:${layerOrHandler}` : event;
      const handler = callback ?? layerOrHandler;
      if (handlers.get(key) === handler) handlers.delete(key);
    },
    getCanvas: () => ({ style: { cursor: "" } }),
    getContainer: () => document.createElement("div"),
    easeTo: vi.fn(),
    setStyleUnavailable: (value: boolean) => { styleUnavailable = value; },
  };
  return { map, sources, layers, images, handlers, sourceSetData, zoomToCluster, setStyleUnavailable: map.setStyleUnavailable };
}

beforeEach(() => {
  markerInstances.length = 0;
  popupInstances.length = 0;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => ({
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    getImageData: () => ({ data: new Uint8ClampedArray(64 * 64 * 4), width: 64, height: 64 }),
  }) as unknown as CanvasRenderingContext2D);
});

describe("VehicleLayer", () => {
  it("builds only valid point features and preserves true heading/status values", () => {
    const collection = buildVehicleFeatureCollection([
      { ...createVehicle("truck-1", 106.7, 10.8), status: "moving", bearing: 425 },
      createVehicle("no-coordinate", 0, 0),
    ], "truck-1");

    expect(collection.features).toHaveLength(1);
    expect(collection.features[0]).toMatchObject({
      id: "truck-1",
      geometry: { coordinates: [106.7, 10.8] },
      properties: { status: "in_use", heading: 65, plate: "truck-1", selected: true },
    });
  });

  it("normalizes every vehicle state to an icon status and omits a missing heading", () => {
    const states = ["moving", "idle", "unknown", "maintenance", "out_of_service", "signal_lost", "available"] as const;
    const collection = buildVehicleFeatureCollection(
      states.map((status, index) => ({ ...createVehicle(`truck-${index}`, 106.7, 10.8 + index / 100), status, bearing: null })),
    );

    expect(collection.features.map((feature) => feature.properties.status)).toEqual([
      "in_use",
      "available",
      "unknown",
      "maintenance",
      "out_of_service",
      "signal_lost",
      "available",
    ]);
    // No heading → no `heading` property, so the arrow layer's `has heading` filter skips it.
    expect(collection.features.every((feature) => !("heading" in feature.properties))).toBe(true);
  });

  it("uses one clustered GeoJSON source and truck symbol layers for 500 vehicles", () => {
    const mock = createMockMap();
    const vehicles = Array.from({ length: 500 }, (_, index) =>
      createVehicle(`truck-${index}`, 106.5 + index / 100_000, 10.7 + index / 100_000),
    );

    render(
      <MapContext.Provider value={mock.map as unknown as MapboxMap}>
        <VehicleLayer vehicles={vehicles} selectedId="truck-0" />
      </MapContext.Provider>,
    );

    const source = mock.sources.get("vehicles");
    expect(source).toBeDefined();
    expect(mock.layers.has("vehicle-clusters")).toBe(true);
    expect(mock.layers.has("vehicle-cluster-count")).toBe(true);
    expect(mock.layers.has("vehicle-icons")).toBe(true);
    expect(mock.layers.get("vehicle-icons")).toMatchObject({ slot: "top" });
    // Shared icon set: icon images come from installMapIcons. Fleet trucks first, then the
    // selected vehicle's GPS puck, then its heading arrow on top.
    expect(JSON.stringify(mock.layers.get("vehicle-icons"))).toContain("ceta-vehicle-");
    const layerOrder = [...mock.layers.keys()];
    expect(layerOrder.indexOf("vehicle-icons")).toBeLessThan(layerOrder.indexOf("vehicle-location"));
    expect(layerOrder.indexOf("vehicle-location")).toBeLessThan(layerOrder.indexOf("vehicle-heading"));
    expect(mock.layers.has("vehicle-labels")).toBe(false);
    expect(mock.layers.has("vehicle-selected-halo")).toBe(false);
    expect(mock.images.size).toBe(0);
    expect(mock.sourceSetData).toHaveBeenCalled();
    const latestCollection = mock.sourceSetData.mock.calls.at(-1)?.[0];
    expect(latestCollection.features).toHaveLength(500);
    expect(latestCollection.features[0].properties.selected).toBe(true);
  });

  it("zooms into clusters and synchronizes vehicle clicks", () => {
    const mock = createMockMap();
    const onSelect = vi.fn();
    render(
      <MapContext.Provider value={mock.map as unknown as MapboxMap}>
        <VehicleLayer vehicles={[createVehicle("truck-7", 106.7, 10.8)]} onSelect={onSelect} />
      </MapContext.Provider>,
    );

    act(() => {
      mock.handlers.get("click:vehicle-clusters")?.({
        features: [{ properties: { cluster_id: 4 }, geometry: { type: "Point", coordinates: [106.7, 10.8] } }],
      } as never);
    });
    expect(mock.zoomToCluster).toHaveBeenCalledWith(4, expect.any(Function));
    expect(mock.map.easeTo).toHaveBeenCalledWith({ center: [106.7, 10.8], zoom: 7.25, duration: 450 });

    act(() => {
      mock.handlers.get("click:vehicle-icons")?.({ features: [{ properties: { id: "truck-7" } }] } as never);
    });
    expect(onSelect).toHaveBeenCalledWith("truck-7");
  });

  it("shows code, plate and status on hover and drops the tooltip on leave and unmount", () => {
    const mock = createMockMap();
    const view = render(
      <MapContext.Provider value={mock.map as unknown as MapboxMap}>
        <VehicleLayer vehicles={[{ ...createVehicle("t1", 106.7, 10.8), status: "moving", code: "TRK-001", label: "51C-123.45" }]} />
      </MapContext.Provider>,
    );
    const move = mock.handlers.get("mousemove:vehicle-icons") as unknown as (event: unknown) => void;
    const leave = mock.handlers.get("mouseleave:vehicle-icons") as unknown as () => void;
    expect(move).toBeTypeOf("function");

    act(() => move({
      features: [{
        id: "t1",
        geometry: { type: "Point", coordinates: [106.7, 10.8] },
        properties: { id: "t1", plate: "51C-123.45", code: "TRK-001", status: "in_use", updatedAt: "", stale: false },
      }],
    }));
    expect(popupInstances).toHaveLength(1);
    expect(popupInstances[0]?.content?.textContent).toContain("TRK-001 · 51C-123.45");
    expect(popupInstances[0]?.content?.textContent).toContain("Đang chạy");

    act(() => leave());
    expect(popupInstances[0]?.remove).toHaveBeenCalled();

    view.unmount();
    expect(mock.handlers.has("mousemove:vehicle-icons")).toBe(false);
  });

  it("removes source, layers, images, and listeners when unmounted", () => {
    const mock = createMockMap();
    const view = render(
      <MapContext.Provider value={mock.map as unknown as MapboxMap}>
        <VehicleLayer vehicles={[createVehicle("truck-7", 106.7, 10.8)]} />
      </MapContext.Provider>,
    );

    view.unmount();

    expect(mock.sources.has("vehicles")).toBe(false);
    expect(mock.layers.size).toBe(0);
    expect(mock.images.size).toBe(0);
    expect(mock.handlers.size).toBe(0);
  });

  it("does not throw during cleanup when the WebGL context removed the style", () => {
    const mock = createMockMap();
    const view = render(
      <MapContext.Provider value={mock.map as unknown as MapboxMap}>
        <VehicleLayer vehicles={[createVehicle("truck-7", 106.7, 10.8)]} />
      </MapContext.Provider>,
    );

    mock.setStyleUnavailable(true);
    expect(() => view.unmount()).not.toThrow();
  });

  it("draws the selected vehicle as a GPS puck with its plate, and no DOM callout", () => {
    const mock = createMockMap();
    const vehicles = [createVehicle("truck-1", 106.7, 10.8), createVehicle("truck-2", 105.8, 21.0)];
    render(
      <MapContext.Provider value={mock.map as unknown as MapboxMap}>
        <VehicleLayer vehicles={vehicles} selectedId="truck-1" />
      </MapContext.Provider>,
    );

    // The location layer carries the only plate label; fleet trucks have none.
    const location = JSON.stringify(mock.layers.get("vehicle-location"));
    expect(location).toContain("ceta-vehicle-location");
    expect(location).toContain('"text-field":["get","plate"]');
    expect(JSON.stringify(mock.layers.get("vehicle-icons"))).not.toContain("text-field");
    // The label moves with text-offset; the GPS point itself is never shifted.
    expect(location).not.toContain("icon-offset");
    expect(markerInstances).toHaveLength(0);

    const collection = mock.sourceSetData.mock.calls.at(-1)?.[0];
    expect(collection.features.map((feature: { properties: { selected: boolean } }) => feature.properties.selected)).toEqual([true, false]);
    expect(collection.features[0].geometry.coordinates).toEqual([106.7, 10.8]);
  });

  it("selects a vehicle from its GPS puck as well as from its truck icon", () => {
    const mock = createMockMap();
    const onSelect = vi.fn();
    render(
      <MapContext.Provider value={mock.map as unknown as MapboxMap}>
        <VehicleLayer vehicles={[createVehicle("truck-7", 106.7, 10.8)]} selectedId="truck-7" onSelect={onSelect} />
      </MapContext.Provider>,
    );
    act(() => {
      mock.handlers.get("click:vehicle-location")?.({ features: [{ properties: { id: "truck-7" } }] } as never);
    });
    expect(onSelect).toHaveBeenCalledWith("truck-7");
    expect(mock.handlers.has("mousemove:vehicle-location")).toBe(true);
  });

  it("updates GPS positions and headings through setData without re-adding layers", () => {
    const mock = createMockMap();
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => undefined);
    const vehicle = createVehicle("truck-1", 106.7, 10.8);
    const view = render(
      <MapContext.Provider value={mock.map as unknown as MapboxMap}>
        <VehicleLayer vehicles={[vehicle]} selectedId="truck-1" />
      </MapContext.Provider>,
    );
    const addLayer = vi.spyOn(mock.map, "addLayer");
    const addSource = vi.spyOn(mock.map, "addSource");

    // Heading only: written straight away, no animation needed.
    view.rerender(
      <MapContext.Provider value={mock.map as unknown as MapboxMap}>
        <VehicleLayer vehicles={[{ ...vehicle, bearing: 180 }]} selectedId="truck-1" />
      </MapContext.Provider>,
    );
    expect(mock.sourceSetData.mock.calls.at(-1)?.[0].features[0].properties.heading).toBe(180);

    // A stream of GPS fixes: each one animates through the same source.
    for (const [lng, lat] of [[106.71, 10.81], [106.72, 10.82], [106.73, 10.83]]) {
      view.rerender(
        <MapContext.Provider value={mock.map as unknown as MapboxMap}>
          <VehicleLayer vehicles={[{ ...vehicle, lng, lat, bearing: 45 }]} selectedId="truck-1" />
        </MapContext.Provider>,
      );
      act(() => frames.at(-1)?.(performance.now() + 5_000));
      expect(mock.sourceSetData.mock.calls.at(-1)?.[0].features[0].geometry.coordinates).toEqual([lng, lat]);
    }
    expect(addLayer).not.toHaveBeenCalled();
    expect(addSource).not.toHaveBeenCalled();
    expect(markerInstances).toHaveLength(0);
  });
});

describe("vehicle focus helpers", () => {
  const items = [
    { id: "current", lng: 106.6, lat: 10.7, status: "moving" as const, label: "51C-123.45", code: "TRK-001" },
    { id: "suggested", lng: 105.78, lat: 19.8, status: "idle" as const, label: "36C-334.45", code: "TRK-020" },
  ];

  it("prefers the explicit id, then the number, then the load's own truck", async () => {
    const { resolveFocusVehicle } = await import("@/components/map/vehicleLayer.utils");
    const load = { assignedTruckId: "current", assignedTruckNumber: "TRK-001" };
    expect(resolveFocusVehicle(items, { focusVehicleId: "suggested", load })?.id).toBe("suggested");
    // The AI suggestion carries the fleet code (TRK-020), not the plate.
    expect(resolveFocusVehicle(items, { focusVehicleNumber: "TRK-020", load })?.id).toBe("suggested");
    expect(resolveFocusVehicle(items, { focusVehicleNumber: "36c-334.45" })?.id).toBe("suggested");
    expect(resolveFocusVehicle(items, { load })?.id).toBe("current");
    expect(resolveFocusVehicle(items, {})).toBeUndefined();
  });

  it("dims every other vehicle only while the selected one is on the map", () => {
    const dimmed = (selectedId?: string) =>
      buildVehicleFeatureCollection(items, selectedId).features.map((feature) => [feature.id, feature.properties.dimmed]);
    expect(dimmed("suggested")).toEqual([["current", true], ["suggested", false]]);
    expect(dimmed("missing")).toEqual([["current", false], ["suggested", false]]);
    expect(dimmed()).toEqual([["current", false], ["suggested", false]]);
  });

  it("flags a delivered load's truck that still sits at the pickup point", async () => {
    const { isStalePositionForLoad } = await import("@/components/map/vehicleLayer.utils");
    const atPickup = { lng: 106.7001, lat: 10.8001 };
    const delivered = { status: "delivered" as const, originLatitude: 10.8, originLongitude: 106.7 };
    expect(isStalePositionForLoad(atPickup, delivered)).toBe(true);
    expect(isStalePositionForLoad({ lng: 105.78, lat: 19.8 }, delivered)).toBe(false);
    expect(isStalePositionForLoad(atPickup, { ...delivered, status: "in_transit" as const })).toBe(false);
    expect(isStalePositionForLoad(atPickup, null)).toBe(false);
  });
});
