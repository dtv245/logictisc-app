import { describe, expect, it } from "vitest";

import type { TripStopExecution } from "@/types/trips/trips.types";
import { tripStopsToWaypoints } from "@/utils/loads/loadMapWaypoints";

const stop = (over: Partial<TripStopExecution>): TripStopExecution => ({
  id: "s", tripId: "t1", loadId: "other", order: 1, type: "PICKUP", status: "PENDING", latitude: 10.8, longitude: 106.6, ...over,
});

describe("tripStopsToWaypoints", () => {
  const labels = { pickup: "Lấy hàng", delivery: "Giao hàng" };

  it("keeps only other loads' stops with real coordinates, numbered by trip order", () => {
    const waypoints = tripStopsToWaypoints(
      [
        stop({ id: "s3", order: 3, type: "DELIVERY", addressCity: "Đà Nẵng", status: "DEPARTED", latitude: 16.05, longitude: 108.2 }),
        stop({ id: "s1", order: 1, loadId: "101" }),
        stop({ id: "s2", order: 2, addressLine1: "12 Lê Lợi", addressCity: "Huế" }),
        stop({ id: "s4", order: 4, latitude: null, longitude: null }),
      ],
      "101",
      labels,
    );
    expect(waypoints.map((w) => [w.id, w.sequence, w.kind, w.done])).toEqual([
      ["s2", 2, "pickup", false],
      ["s3", 3, "delivery", true],
    ]);
    expect(waypoints[0]).toMatchObject({ label: "Lấy hàng", address: "12 Lê Lợi, Huế", lat: 10.8, lng: 106.6 });
  });

  it("returns nothing when every stop belongs to the current load", () => {
    expect(tripStopsToWaypoints([stop({ loadId: "101" })], "101", labels)).toEqual([]);
  });
});
