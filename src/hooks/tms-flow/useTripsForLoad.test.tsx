import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Trip } from "@/types/trips/trip.types";

const harness = vi.hoisted(() => ({
  trips: [] as Trip[],
  stops: [] as { loadId: string }[],
}));

vi.mock("@/hooks/auth/useCurrentTenant", () => ({
  useCurrentTenant: () => ({ tenant: { tenantKey: "tenant-a" } }),
}));

vi.mock("@refinedev/core", () => ({
  useCustom: (args: { url: string }) => {
    if (args.url.startsWith("/api/trips/")) {
      return { data: { data: harness.stops }, isLoading: false, isError: false };
    }
    return {
      data: { data: { items: harness.trips } },
      isLoading: false,
      isError: false,
    };
  },
}));

import { useTripsForLoad } from "@/hooks/tms-flow/useTripsForLoad";

const trip = (id: string, status: string, dispatchedAt: string): Trip => ({
  id,
  name: id,
  number: 1,
  status,
  totalDistance: 10,
  dispatchedAt,
});

describe("useTripsForLoad", () => {
  beforeEach(() => {
    harness.trips = [];
    harness.stops = [];
  });

  it("returns the verified open trip", async () => {
    harness.trips = [
      trip("open", "dispatched", "2026-02-01T00:00:00Z"),
      trip("old", "completed", "2026-01-01T00:00:00Z"),
    ];
    harness.stops = [{ loadId: "load-1" }];

    const { result } = renderHook(() => useTripsForLoad("load-1"));

    await waitFor(() => expect(result.current.trip?.id).toBe("open"));
  });

  it("fails closed when the candidate does not actually carry the load", async () => {
    // Simulates an older backend that ignores `loadId` and returns every trip.
    harness.trips = [trip("unrelated", "dispatched", "2026-02-01T00:00:00Z")];
    harness.stops = [{ loadId: "another-load" }];

    const { result } = renderHook(() => useTripsForLoad("load-1"));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.trip).toBeNull();
  });

  it("does not query without a load id", () => {
    harness.trips = [trip("unrelated", "dispatched", "2026-02-01T00:00:00Z")];
    const { result } = renderHook(() => useTripsForLoad(null));
    expect(result.current.trip).toBeNull();
  });
});
