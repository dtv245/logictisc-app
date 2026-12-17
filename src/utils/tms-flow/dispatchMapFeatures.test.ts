/** TEST-07 / SPLIT-02: data helpers behind the dispatch map. */
import { describe, expect, it } from "vitest";
import {
  buildRouteFeatureCollection,
  buildVehiclesFeatureCollection,
  escapeHtml,
  statusColors,
  statusSymbol,
} from "@/utils/tms-flow/dispatchMapFeatures";
import type { DispatchMapVehiclePoint } from "@/types/tms-flow/mapbox.types";

describe("dispatch map features", () => {
  it("escapes popup text", () => {
    expect(escapeHtml(`<b>"Xe" & 'tải'</b>`)).toBe("&lt;b&gt;&quot;Xe&quot; &amp; &#39;tải&#39;&lt;/b&gt;");
  });

  it("draws no route for fewer than two points and marks straight-line fallbacks as dashed", () => {
    expect(buildRouteFeatureCollection([[105.8, 21]], false).features).toHaveLength(0);
    const route = buildRouteFeatureCollection([[105.8, 21], [106.6, 20.8]], true);
    expect(route.features[0]?.properties).toEqual({ mode: "dashed" });
    expect(buildRouteFeatureCollection([[105.8, 21], [106.6, 20.8]], false).features[0]?.properties).toEqual({ mode: "driving" });
  });

  it("turns vehicles into GeoJSON points in lng/lat order", () => {
    const vehicle = { id: "t1", licensePlate: "29C-1", lat: 21, lng: 105.8, displayStatus: "available", isAssignedToSelectedLoad: true } as DispatchMapVehiclePoint;
    const [feature] = buildVehiclesFeatureCollection([vehicle]).features;
    expect(feature?.geometry.coordinates).toEqual([105.8, 21]);
    expect(feature?.properties).toMatchObject({ id: "t1", driverName: "", isAssigned: 1 });
  });

  it("gives each status a distinct symbol and colour", () => {
    expect(statusSymbol("signal_lost")).toBe("▲");
    expect(statusSymbol("available")).toBe("✓");
    expect(statusColors("available").border).toBe("#15803d");
    expect(statusColors("maintenance")).toEqual(statusColors("signal_lost"));
  });
});
