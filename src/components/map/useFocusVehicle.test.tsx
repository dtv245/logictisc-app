import type { Map as MapboxMap } from "mapbox-gl";
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MapContext, MapInsetsContext, type MapInsets } from "@/components/map/MapContext";
import { useFocusVehicle, type UseFocusVehicleOptions } from "@/components/map/useFocusVehicle";

function Probe(props: UseFocusVehicleOptions) {
  useFocusVehicle(props);
  return null;
}

function setup() {
  const map = { getStyle: () => ({}), flyTo: vi.fn(), fitBounds: vi.fn() };
  const view = (props: UseFocusVehicleOptions, insets: MapInsets = { top: 60, right: 300, bottom: 180, left: 340 }) => (
    <MapContext.Provider value={map as unknown as MapboxMap}>
      <MapInsetsContext.Provider value={insets}>
        <Probe {...props} />
      </MapInsetsContext.Provider>
    </MapContext.Provider>
  );
  return { map, view };
}

beforeEach(() => {
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    callback(0);
    return 1;
  });
});

afterEach(() => vi.restoreAllMocks());

describe("useFocusVehicle", () => {
  it("frames vehicle, A and B clear of the open panels without keeping that padding", () => {
    const { map, view } = setup();
    render(view({ focusKey: "t1|load-1", vehicle: [106.6, 10.7], pickup: [106.7, 10.8], dropoff: [105.8, 19.8] }));

    expect(map.fitBounds).toHaveBeenCalledTimes(1);
    expect(map.fitBounds.mock.calls[0]?.[1]).toMatchObject({
      padding: { top: 100, right: 340, bottom: 220, left: 380 },
      retainPadding: false,
      duration: 800,
    });
  });

  it("moves again for a new vehicle but not for a data refresh of the same one", () => {
    const { map, view } = setup();
    const { rerender } = render(view({ focusKey: "t1", vehicle: [106.6, 10.7], mode: "vehicle" }));
    rerender(view({ focusKey: "t1", vehicle: [106.61, 10.71], mode: "vehicle" }));
    expect(map.flyTo).toHaveBeenCalledTimes(1);

    rerender(view({ focusKey: "t2", vehicle: [105.78, 19.8], mode: "vehicle" }));
    expect(map.flyTo).toHaveBeenCalledTimes(2);
    expect(map.flyTo.mock.calls[1]?.[0]).toMatchObject({ center: [105.78, 19.8], retainPadding: false });
  });

  it("refocuses when a panel opens or closes", () => {
    const { map, view } = setup();
    const props = { focusKey: "t1", vehicle: [106.6, 10.7] as const, mode: "vehicle" as const };
    const { rerender } = render(view(props));
    rerender(view(props, { top: 60, right: 0, bottom: 180, left: 340 }));
    expect(map.flyTo).toHaveBeenCalledTimes(2);
    expect(map.flyTo.mock.calls[1]?.[0]).toMatchObject({ padding: { right: 40 } });
  });

  it("does nothing when disabled or when there is nothing to show", () => {
    const { map, view } = setup();
    render(view({ focusKey: "x", vehicle: [106.6, 10.7], enabled: false }));
    render(view({ focusKey: "y" }));
    expect(map.flyTo).not.toHaveBeenCalled();
    expect(map.fitBounds).not.toHaveBeenCalled();
  });
});
