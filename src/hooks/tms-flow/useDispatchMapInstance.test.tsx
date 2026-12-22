import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDispatchMapInstance } from "@/hooks/tms-flow/useDispatchMapInstance";

const mapbox = vi.hoisted(() => {
  const handlers = new Map<string, (event?: unknown) => void>();
  const map = {
    on: vi.fn((event: string, handler: (event?: unknown) => void) => handlers.set(event, handler)),
    remove: vi.fn(),
    resize: vi.fn(),
    setStyle: vi.fn(),
    getStyle: vi.fn(() => ({ layers: [] })),
    getSource: vi.fn(() => ({})),
    getLayer: vi.fn(() => ({})),
    addSource: vi.fn(),
    addLayer: vi.fn(),
    setLayoutProperty: vi.fn(),
  };
  const MapCtor = vi.fn(function MapMock() {
    return map;
  });
  return { handlers, map, MapCtor, supported: vi.fn(() => true) };
});

vi.mock("mapbox-gl", () => ({
  default: { Map: mapbox.MapCtor, supported: mapbox.supported, accessToken: "" },
}));
vi.mock("@/lib/mapbox/mapboxContext", () => ({ releaseMapboxContext: vi.fn() }));
// jsdom never decodes images, so the icon loader is replaced by a spy.
const icons = vi.hoisted(() => {
  const uninstall = vi.fn();
  return { uninstall, install: vi.fn<(map: unknown) => () => void>(() => uninstall) };
});
vi.mock("@/lib/mapbox/registerMapIcons", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/mapbox/registerMapIcons")>()),
  installMapIcons: icons.install,
}));

const options = (overrides = {}) => ({
  containerRef: { current: document.createElement("div") },
  accessToken: "pk.test",
  overviewMode: false,
  styleUrl: "mapbox://styles/mapbox/light-v11",
  primaryColor: "#1a73e8",
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  mapbox.handlers.clear();
  mapbox.supported.mockReturnValue(true);
});

describe("useDispatchMapInstance", () => {
  it("installs the shared map icons on the new map and removes them before the map goes", () => {
    icons.install.mockClear();
    icons.uninstall.mockClear();
    const { unmount } = renderHook((props) => useDispatchMapInstance(props), { initialProps: options() });

    expect(icons.install).toHaveBeenCalledOnce();
    expect(icons.install.mock.calls[0][0]).toBe(mapbox.map);

    unmount();
    expect(icons.uninstall).toHaveBeenCalledOnce();
    expect(icons.uninstall.mock.invocationCallOrder[0]).toBeLessThan(mapbox.map.remove.mock.invocationCallOrder[0]);
  });

  it("creates one map, is ready after load, and disposes markers before removing it", () => {
    const onDispose = vi.fn();
    const { result, rerender, unmount } = renderHook((props) => useDispatchMapInstance(props), {
      initialProps: options({ onDispose }),
    });
    expect(mapbox.MapCtor).toHaveBeenCalledOnce();
    expect(result.current.mapReady).toBe(false);
    act(() => mapbox.handlers.get("load")?.());
    expect(result.current.mapReady).toBe(true);
    expect(result.current.mapRef.current).toBe(mapbox.map);

    rerender(options({ onDispose, styleUrl: "mapbox://styles/mapbox/dark-v11" }));
    expect(mapbox.MapCtor).toHaveBeenCalledOnce();
    expect(mapbox.map.setStyle).toHaveBeenCalledWith("mapbox://styles/mapbox/dark-v11");

    unmount();
    expect(onDispose).toHaveBeenCalledOnce();
    expect(mapbox.map.remove).toHaveBeenCalledOnce();
    expect(onDispose.mock.invocationCallOrder[0]).toBeLessThan(mapbox.map.remove.mock.invocationCallOrder[0]);
  });

  it("reports when WebGL is unavailable and creates no map", () => {
    mapbox.supported.mockReturnValue(false);
    const onMapUnavailable = vi.fn();
    renderHook(() => useDispatchMapInstance(options({ onMapUnavailable })));
    expect(onMapUnavailable).toHaveBeenCalledWith("webgl_unsupported");
    expect(mapbox.MapCtor).not.toHaveBeenCalled();
  });

  it("reports an error raised before the style loaded", () => {
    const onMapUnavailable = vi.fn();
    renderHook(() => useDispatchMapInstance(options({ onMapUnavailable })));
    act(() => mapbox.handlers.get("error")?.({ error: new Error("boom") }));
    expect(onMapUnavailable).toHaveBeenCalledWith("map_init_error");
  });
});
