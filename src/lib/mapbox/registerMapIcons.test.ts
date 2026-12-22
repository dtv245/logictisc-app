import type { Map as MapboxMap } from "mapbox-gl";
import { describe, expect, it, vi } from "vitest";

import { buildMapIconSvg, buildVehicleHeadingSvg } from "@/lib/mapbox/mapIcons";
import { installMapIcons, mapIconImageId } from "@/lib/mapbox/registerMapIcons";

function createMap(styleLoaded = false) {
  const handlers = new Map<string, Set<(event?: unknown) => void>>();
  const images = new Map<string, { width: number; height: number; options: unknown }>();
  const map = {
    isStyleLoaded: vi.fn(() => styleLoaded),
    getStyle: () => ({ name: "Mapbox Light" }),
    on: vi.fn((event: string, handler: (event?: unknown) => void) => {
      if (!handlers.has(event)) handlers.set(event, new Set());
      handlers.get(event)!.add(handler);
    }),
    off: vi.fn((event: string, handler: (event?: unknown) => void) => handlers.get(event)?.delete(handler)),
    hasImage: (id: string) => images.has(id),
    addImage: vi.fn((id: string, image: { width: number; height: number }, options: unknown) =>
      images.set(id, { width: image.width, height: image.height, options })),
    updateImage: vi.fn(),
  };
  const emit = (event: string, payload?: unknown) => handlers.get(event)?.forEach((handler) => handler(payload));
  return { map, images, emit, handlerCount: (event: string) => handlers.get(event)?.size ?? 0 };
}

describe("installMapIcons", () => {
  it("fills a missing icon at once with a transparent image of the final size", () => {
    const { map, images, emit } = createMap();
    installMapIcons(map as unknown as MapboxMap);

    emit("styleimagemissing", { id: mapIconImageId("stop-pickup") });
    emit("styleimagemissing", { id: mapIconImageId("vehicle-heading") });

    const pin = buildMapIconSvg("stop-pickup", "light", 2);
    expect(images.get(mapIconImageId("stop-pickup"))).toMatchObject({
      width: pin.width,
      height: pin.height,
      options: { pixelRatio: 2, sdf: false },
    });
    const heading = buildVehicleHeadingSvg(2);
    expect(images.get(mapIconImageId("vehicle-heading"))).toMatchObject({
      width: heading.width,
      height: heading.height,
      options: { pixelRatio: 2, sdf: true },
    });
  });

  it("loads trucks at a higher resolution so their details stay sharp", () => {
    const { map, images, emit } = createMap();
    installMapIcons(map as unknown as MapboxMap);

    emit("styleimagemissing", { id: mapIconImageId("vehicle-in_use") });

    const truck = buildMapIconSvg("vehicle-in_use", "light", 4);
    expect(images.get(mapIconImageId("vehicle-in_use"))).toMatchObject({
      width: truck.width,
      height: truck.height,
      options: { pixelRatio: 4, sdf: false },
    });
  });

  it("leaves images that are not part of the icon set alone", () => {
    const { map, emit } = createMap();
    installMapIcons(map as unknown as MapboxMap);

    emit("styleimagemissing", { id: "dispatch-truck" });
    emit("styleimagemissing", { id: mapIconImageId("vehicle-nonexistent" as never) });

    expect(map.addImage).not.toHaveBeenCalled();
  });

  it("detaches every listener on cleanup", () => {
    const { map, handlerCount } = createMap();
    const uninstall = installMapIcons(map as unknown as MapboxMap);
    expect(handlerCount("style.load")).toBe(1);
    expect(handlerCount("styleimagemissing")).toBe(1);

    uninstall();

    expect(handlerCount("style.load")).toBe(0);
    expect(handlerCount("styleimagemissing")).toBe(0);
  });
});
