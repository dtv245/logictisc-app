import { describe, expect, it } from "vitest";

import type { TripStopExecution } from "@/types/trips/trips.types";
import { isLockedStop, moveStop, pickupAfterDeliveryLoads, sameOrder } from "@/utils/trips/stopReorder";

const stop = (id: string, loadId: string, type: string, status = "PENDING"): TripStopExecution =>
  ({ id, tripId: "t1", loadId, order: 0, type, status });

describe("stopReorder", () => {
  const plan = [stop("a1", "A", "PICKUP", "DEPARTED"), stop("b1", "B", "PICKUP"), stop("a2", "A", "DELIVERY"), stop("b2", "B", "DELIVERY")];

  it("locks every stop that is no longer PENDING", () => {
    expect(plan.map(isLockedStop)).toEqual([true, false, false, false]);
  });

  it("swaps two pending neighbours and refuses to move a locked stop or past the ends", () => {
    expect(moveStop(plan, 1, 1)?.map((s) => s.id)).toEqual(["a1", "a2", "b1", "b2"]);
    expect(moveStop(plan, 1, -1)).toBeNull();
    expect(moveStop(plan, 3, 1)).toBeNull();
    expect(moveStop(plan, 0, 1)).toBeNull();
  });

  it("finds loads whose delivery comes before their pickup", () => {
    expect(pickupAfterDeliveryLoads(plan)).toEqual([]);
    expect(pickupAfterDeliveryLoads([plan[0], plan[3], plan[1], plan[2]])).toEqual(["B"]);
  });

  it("compares orders by stop id", () => {
    expect(sameOrder(plan, [...plan])).toBe(true);
    expect(sameOrder(plan, moveStop(plan, 1, 1)!)).toBe(false);
  });
});
