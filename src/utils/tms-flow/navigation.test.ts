import { describe, expect, it } from "vitest";

import { buildTmsUrl } from "@/utils/tms-flow/navigation";

describe("buildTmsUrl", () => {
  it("opens dispatch on an order or on one suggestion", () => {
    expect(buildTmsUrl("dispatch")).toBe("/tms/dispatch");
    expect(buildTmsUrl("dispatch", { shipmentId: "load-1", truckId: "t1" })).toBe("/tms/dispatch?shipment=load-1");
    expect(buildTmsUrl("dispatch", { shipmentId: "load-1", decisionId: "decision-1" })).toBe(
      "/tms/dispatch?shipment=load-1&decision=decision-1",
    );
  });

  it("builds live tracking and trips URLs with stable ids only", () => {
    expect(
      buildTmsUrl("liveTracking", { truckId: "truck-1", shipmentId: "load-1" }),
    ).toBe("/tms/live-tracking?truck=truck-1&shipment=load-1");
    expect(buildTmsUrl("liveTracking", { vehicleFilter: "risk" })).toBe(
      "/tms/live-tracking?vehicleFilter=risk",
    );
    // "all" is the default filter, so it never reaches the URL.
    expect(buildTmsUrl("liveTracking", { vehicleFilter: "all" })).toBe("/tms/live-tracking");

    expect(
      buildTmsUrl("trips", {
        tripId: "trip-1",
        truckId: "truck-1",
        shipmentId: "load-1",
        pageSize: 10,
        current: 2,
      }),
    ).toBe(
      "/trips?trip=trip-1&truck=truck-1&shipment=load-1&pageSize=10&current=2",
    );
  });

  it("builds detail URLs and falls back when the path id is missing", () => {
    expect(
      buildTmsUrl("tripShow", { tripId: "trip-1", truckId: "truck-1" }),
    ).toBe("/trips/show/trip-1?truck=truck-1");

    expect(buildTmsUrl("tripShow", { truckId: "truck-1" })).toBe(
      "/trips?truck=truck-1",
    );

    expect(
      buildTmsUrl("shipmentDetail", {
        shipmentId: "load-1",
        truckId: "truck-1",
      }),
    ).toBe("/loads/show/load-1?tab=dispatch");

    expect(buildTmsUrl("shipmentDetail", {})).toBe("/tms/dispatch");
  });

  it("never emits empty parameters", () => {
    expect(
      buildTmsUrl("trips", {
        tripId: "",
        truckId: "  ",
        pageSize: "",
        current: null,
      }),
    ).toBe("/trips");
  });

  it("encodes ids in paths", () => {
    expect(buildTmsUrl("tripShow", { tripId: "a/b" })).toBe(
      "/trips/show/a%2Fb",
    );
  });
});
