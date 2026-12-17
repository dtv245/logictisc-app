import { describe, expect, it } from "vitest";

import type { Trip } from "@/types/trips/trip.types";
import { selectTripForLoad } from "@/utils/tms-flow/tripForLoad";

const trip = (overrides: Partial<Trip>): Trip => ({
  id: "t",
  name: "Trip",
  number: 1,
  status: "planned",
  totalDistance: 10,
  ...overrides,
});

describe("selectTripForLoad", () => {
  it("returns null when the load has no trip", () => {
    expect(selectTripForLoad([])).toBeNull();
  });

  it("prefers the most recently dispatched open trip", () => {
    const selected = selectTripForLoad([
      trip({ id: "old-open", status: "dispatched", dispatchedAt: "2026-01-01T00:00:00Z" }),
      trip({ id: "new-open", status: "active", dispatchedAt: "2026-02-01T00:00:00Z" }),
      trip({ id: "new-closed", status: "completed", dispatchedAt: "2026-03-01T00:00:00Z" }),
    ]);
    expect(selected?.id).toBe("new-open");
  });

  it("falls back to the most recent trip when every trip is closed", () => {
    const selected = selectTripForLoad([
      trip({ id: "older", status: "completed", dispatchedAt: "2026-01-01T00:00:00Z" }),
      trip({ id: "newer", status: "CANCELLED", dispatchedAt: "2026-02-01T00:00:00Z" }),
    ]);
    expect(selected?.id).toBe("newer");
  });

  it("sorts trips without dispatchedAt last", () => {
    const selected = selectTripForLoad([
      trip({ id: "undated", status: "planned" }),
      trip({ id: "dated", status: "planned", dispatchedAt: "2026-01-01T00:00:00Z" }),
    ]);
    expect(selected?.id).toBe("dated");
  });
});
