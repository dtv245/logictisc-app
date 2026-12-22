import type { Map as MapboxMap } from "mapbox-gl";
import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const popupInstances: Array<{ html: string; lngLat: [number, number] | null; remove: ReturnType<typeof vi.fn> }> = [];

vi.mock("mapbox-gl", async (importOriginal) => {
  const actual = await importOriginal<typeof import("mapbox-gl")>();
  class MockPopup {
    html = "";
    lngLat: [number, number] | null = null;
    remove = vi.fn(() => this);
    constructor() {
      popupInstances.push(this);
    }
    setLngLat(lngLat: [number, number]) {
      this.lngLat = lngLat;
      return this;
    }
    setHTML(html: string) {
      this.html = html;
      return this;
    }
    addTo() {
      return this;
    }
  }
  return { ...actual, default: { ...actual, Popup: MockPopup }, Popup: MockPopup };
});

import { MapContext } from "@/components/map/MapContext";
import { DispatchMapLayers } from "@/components/map/DispatchMapLayers";
import { MAP_ICON_PALETTE } from "@/lib/mapbox/mapIcons";

function createMockMap() {
  const sources = new Map<string, { setData: ReturnType<typeof vi.fn> }>();
  const layers = new Map<string, Record<string, unknown>>();
  const images = new Set<string>();
  const handlers = new Map<string, (event: never) => void>();
  const featureState = new Map<string, Record<string, unknown>>();
  let renderedFeatures: unknown[] = [];
  let styleUnavailable = false;

  const map = {
    isStyleLoaded: () => !styleUnavailable,
    getStyle: () => ({ name: "Mapbox Standard" }),
    hasImage: (id: string) => images.has(id),
    addImage: (id: string) => images.add(id),
    removeImage: (id: string) => images.delete(id),
    addSource: (id: string) => sources.set(id, { setData: vi.fn() }),
    getSource: (id: string) => {
      if (styleUnavailable) throw new Error("Map style is unavailable");
      return sources.get(id);
    },
    removeSource: (id: string) => sources.delete(id),
    addLayer: (layer: Record<string, unknown>) => layers.set(String(layer.id), layer),
    getLayer: (id: string) => {
      if (styleUnavailable) throw new Error("Map style is unavailable");
      return layers.get(id);
    },
    removeLayer: (id: string) => layers.delete(id),
    setPaintProperty: vi.fn(),
    setLayerZoomRange: vi.fn(),
    on: vi.fn((event: string, layer: string | ((event: never) => void), callback?: (event: never) => void) => {
      handlers.set(typeof layer === "string" ? `${event}:${layer}` : event, callback ?? (layer as (event: never) => void));
    }),
    off: vi.fn(),
    queryRenderedFeatures: vi.fn(() => renderedFeatures),
    setFeatureState: vi.fn((target: { source: string; id: number }, state: Record<string, unknown>) => {
      featureState.set(`${target.source}:${target.id}`, state);
    }),
    getCanvas: () => ({ style: { cursor: "" } }),
    easeTo: vi.fn(),
  };

  return {
    map,
    layers,
    images,
    handlers,
    featureState,
    sources,
    setRenderedFeatures: (features: unknown[]) => { renderedFeatures = features; },
    setStyleUnavailable: (value: boolean) => { styleUnavailable = value; },
  };
}

beforeEach(() => {
  popupInstances.length = 0;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => ({
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    getImageData: () => ({ data: new Uint8ClampedArray(64 * 64 * 4), width: 64, height: 64 }),
  }) as unknown as CanvasRenderingContext2D);
});

describe("DispatchMapLayers", () => {
  it("cleans up route, stop, and vehicle layers without throwing after style loss", () => {
    const mock = createMockMap();
    const view = render(
      <MapContext.Provider value={mock.map as unknown as MapboxMap}>
        <DispatchMapLayers vehicles={[]} routeCoordinates={[]} />
      </MapContext.Provider>,
    );

    mock.setStyleUnavailable(true);
    expect(() => view.unmount()).not.toThrow();
  });

  it("draws A/B with the shared pin icons, tip anchored on the coordinate", () => {
    const mock = createMockMap();
    render(
      <MapContext.Provider value={mock.map as unknown as MapboxMap}>
        <DispatchMapLayers
          vehicles={[]}
          routeCoordinates={[]}
          load={{ id: "load-1", originLatitude: 10.77, originLongitude: 106.7, destinationLatitude: 21.03, destinationLongitude: 105.85 }}
        />
      </MapContext.Provider>,
    );

    const pins = mock.layers.get("dispatch-stop-pins") as { layout: Record<string, unknown> };
    expect(pins.layout["icon-image"]).toEqual([
      "match",
      ["get", "badge"],
      "A",
      ["case", ["boolean", ["get", "done"], false], "ceta-stop-pickup-done", "ceta-stop-pickup"],
      ["case", ["boolean", ["get", "done"], false], "ceta-stop-delivery-done", "ceta-stop-delivery"],
    ]);
    expect(pins.layout["icon-anchor"]).toBe("bottom");
    const dots = mock.layers.get("dispatch-stop-dots") as { paint: Record<string, unknown> };
    expect(dots.paint["circle-stroke-color"]).toEqual([
      "match",
      ["get", "badge"],
      "A",
      MAP_ICON_PALETTE.pickup.light,
      MAP_ICON_PALETTE.delivery.light,
    ]);
    // Images are owned by installMapIcons; the layer adds none of its own.
    expect(mock.images.size).toBe(0);
  });

  const load = {
    id: "load-1",
    originCity: "Hồ Chí Minh",
    originLatitude: 10.77,
    originLongitude: 106.7,
    destinationCity: "Hà Nội",
    destinationLatitude: 21.03,
    destinationLongitude: 105.85,
  };
  const stopData = (mock: ReturnType<typeof createMockMap>) =>
    (mock.sources.get("dispatch-stops")?.setData.mock.calls.at(-1)?.[0] ?? { features: [] }) as {
      features: Array<{ properties: { badge: string; done: boolean } }>;
    };
  const routeData = (mock: ReturnType<typeof createMockMap>) =>
    (mock.sources.get("dispatch-route")?.setData.mock.calls.at(-1)?.[0] ?? { features: [] }) as {
      features: Array<{ geometry: { coordinates: [number, number][] } }>;
    };

  it.each([
    ["assigned", { pickup: false, delivery: false }],
    ["in_transit", { pickup: true, delivery: false }],
    ["delivered", { pickup: true, delivery: true }],
  ] as const)("marks the stops a %s load has completed with the check-mark pin", (status, done) => {
    const mock = createMockMap();
    render(
      <MapContext.Provider value={mock.map as unknown as MapboxMap}>
        <DispatchMapLayers vehicles={[]} routeCoordinates={[]} load={{ ...load, status }} />
      </MapContext.Provider>,
    );
    expect(stopData(mock).features.map((feature) => [feature.properties.badge, feature.properties.done])).toEqual([
      ["A", done.pickup],
      ["B", done.delivery],
    ]);
  });

  it("opens the pickup / delivery details when a pin is clicked", () => {
    const mock = createMockMap();
    render(
      <MapContext.Provider value={mock.map as unknown as MapboxMap}>
        <DispatchMapLayers vehicles={[]} routeCoordinates={[]} load={load} />
      </MapContext.Provider>,
    );
    act(() => mock.handlers.get("click:dispatch-stop-pins")?.({ features: [{ properties: { badge: "B" } }] } as never));
    expect(popupInstances).toHaveLength(1);
    expect(popupInstances[0].lngLat).toEqual([105.85, 21.03]);
    expect(popupInstances[0].html).toContain("Hà Nội");
  });

  it("does not anchor an en-route line back to the saved pickup", () => {
    const mock = createMockMap();
    render(
      <MapContext.Provider value={mock.map as unknown as MapboxMap}>
        <DispatchMapLayers
          anchorOriginToPickup={false}
          vehicles={[]}
          routeCoordinates={[[106.8, 10.9], [107.4, 13.2]]}
          load={{ ...load, status: "in_transit" }}
        />
      </MapContext.Provider>,
    );

    expect(routeData(mock).features[0].geometry.coordinates[0]).toEqual([106.8, 10.9]);
    expect(routeData(mock).features[0].geometry.coordinates.at(-1)).toEqual([105.85, 21.03]);
  });

  it("highlights the route when it is clicked and clears it on a click elsewhere", () => {
    const mock = createMockMap();
    render(
      <MapContext.Provider value={mock.map as unknown as MapboxMap}>
        <DispatchMapLayers vehicles={[]} routeCoordinates={[[106.7, 10.77], [105.85, 21.03]]} load={load} />
      </MapContext.Provider>,
    );
    const click = mock.handlers.get("click") as unknown as (event: { point: { x: number; y: number } }) => void;
    mock.setRenderedFeatures([{ id: 1 }]);
    act(() => click({ point: { x: 1, y: 1 } }));
    expect(mock.featureState.get("dispatch-route:1")).toEqual({ highlighted: true });

    mock.setRenderedFeatures([]);
    act(() => click({ point: { x: 9, y: 9 } }));
    expect(mock.featureState.get("dispatch-route:1")).toEqual({ highlighted: false });

    // The route line widens while highlighted.
    const route = mock.layers.get("dispatch-route-line") as { paint: Record<string, unknown> };
    expect(JSON.stringify(route.paint["line-width"])).toContain("feature-state");
  });
});
