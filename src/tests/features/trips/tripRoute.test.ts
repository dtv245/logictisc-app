import { describe, expect, it } from "vitest";

import { buildTripRouteSource } from "@/features/trips/utils/tripRoute";
import type { TripStopExecution } from "@/types/trips/trips.types";

const stop = (
  order: number,
  overrides: Partial<TripStopExecution> = {},
): TripStopExecution => ({
  id: `stop-${order}`,
  tripId: "trip-1",
  order,
  type: "PICKUP",
  status: "PENDING",
  addressCity: `City ${order}`,
  latitude: 10 + order,
  longitude: 106 + order,
  ...overrides,
});

describe("buildTripRouteSource", () => {
  it("uses the first and last located stops after sorting by order", () => {
    const source = buildTripRouteSource([
      stop(3, { addressCity: "Hà Nội", type: "DELIVERY" }),
      stop(1, { addressCity: "Hồ Chí Minh" }),
      stop(2, { addressCity: "Đà Nẵng", type: "BREAK" }),
    ]);

    expect(source).not.toBeNull();
    expect(source?.origin).toMatchObject({
      latitude: 11,
      longitude: 107,
      label: "Hồ Chí Minh",
    });
    expect(source?.destination).toMatchObject({
      latitude: 13,
      longitude: 109,
      label: "Hà Nội",
    });
    expect(source?.stopCount).toBe(3);
    expect(source?.load).toMatchObject({
      originLatitude: 11,
      destinationLatitude: 13,
    });
  });

  it("skips stops without coordinates instead of projecting them onto the line", () => {
    const source = buildTripRouteSource([
      stop(1, { latitude: null, longitude: null }),
      stop(2, { addressCity: "Điểm có tọa độ A" }),
      stop(3, { latitude: null, longitude: null }),
      stop(4, { addressCity: "Điểm có tọa độ B", type: "DELIVERY" }),
    ]);

    expect(source?.origin.label).toBe("Điểm có tọa độ A");
    expect(source?.destination.label).toBe("Điểm có tọa độ B");
    // stopCount counts every returned stop, not only the located ones.
    expect(source?.stopCount).toBe(4);
  });

  it("falls back to the stop type when the city is blank", () => {
    const source = buildTripRouteSource([
      stop(1, { addressCity: "  ", type: "PICKUP" }),
      stop(2, { addressCity: null, type: "DELIVERY" }),
    ]);

    expect(source?.origin.label).toBe("PICKUP");
    expect(source?.destination.label).toBe("DELIVERY");
  });

  it("flags identical endpoints so the UI does not promise a route", () => {
    const source = buildTripRouteSource([
      stop(1, { latitude: 10, longitude: 106, addressCity: "Cùng một điểm" }),
      stop(2, {
        latitude: 10,
        longitude: 106,
        addressCity: "Cùng một điểm",
        type: "DELIVERY",
      }),
    ]);

    expect(source?.samePoint).toBe(true);
    expect(source?.stopCount).toBe(2);
  });

  it("returns null when fewer than two stops have coordinates", () => {
    expect(buildTripRouteSource([])).toBeNull();
    expect(buildTripRouteSource([stop(1)])).toBeNull();
    expect(
      buildTripRouteSource([
        stop(1),
        stop(2, { latitude: null, longitude: null }),
      ]),
    ).toBeNull();
  });
});
