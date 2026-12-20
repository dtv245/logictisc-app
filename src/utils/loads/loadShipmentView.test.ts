import { describe, expect, it } from "vitest";

import type { Load } from "@/types/loads/load.types";
import type { Trip } from "@/types/trips/trip.types";
import { shipmentForTrip } from "@/utils/loads/loadShipmentView";

const load = {
  id: "load-1", number: 1, name: "L", customerId: "c", distance: 10, isHazmat: false, isInProximity: false,
  source: "MANUAL", status: "DISPATCHED", type: "FTL", assignedTruckId: "truck-on-load", assignedTruckNumber: "LOAD-TRK",
} as Load;
const trip = { id: "trip-1", name: "T", number: 9, status: "DISPATCHED", totalDistance: 10, truckId: "truck-on-trip", truckNumber: "51C-123" } as Trip;

describe("shipmentForTrip", () => {
  it("never takes the truck from the load itself", () => {
    const view = shipmentForTrip(load, null);
    expect(view.assignedTruckId).toBeUndefined();
    expect(view.assignedTruckNumber).toBeUndefined();
  });

  it("uses the verified trip's truck", () => {
    expect(shipmentForTrip(load, trip)).toMatchObject({ assignedTruckId: "truck-on-trip", assignedTruckNumber: "51C-123" });
  });
});
