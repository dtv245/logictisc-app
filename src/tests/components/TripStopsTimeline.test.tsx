import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { TripStopExecution } from "@/types/trips/trips.types";

const harness = vi.hoisted(() => ({ stops: [] as TripStopExecution[] }));

vi.mock("@/features/trips/hooks/useTripStopActions", () => ({
  useTripStopActions: () => ({
    stops: harness.stops,
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    isSubmitting: false,
    canExecute: true,
    permissionLoading: false,
    executeTransition: vi.fn(),
  }),
}));

vi.mock("@/features/trips/components/TripStopActions", () => ({
  TripStopActions: () => null,
}));

import { TripStopsTimeline } from "@/features/trips/components/TripStopsTimeline";

const LocationProbe = () => {
  const location = useLocation();
  return <span data-testid="location">{location.pathname}</span>;
};

const stop = (overrides: Partial<TripStopExecution>): TripStopExecution => ({
  id: "stop-1",
  tripId: "trip-1",
  order: 1,
  type: "PICKUP",
  status: "PENDING",
  loadId: "load-1",
  ...overrides,
});

describe("TripStopsTimeline load links", () => {
  beforeEach(() => {
    harness.stops = [];
  });

  it("links each stop to its load", () => {
    harness.stops = [stop({})];
    render(
      <MemoryRouter initialEntries={["/trips/show/trip-1"]}>
        <TripStopsTimeline tripId="trip-1" />
        <LocationProbe />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByTestId("stop-load-link-stop-1"));
    expect(screen.getByTestId("location")).toHaveTextContent(
      "/tms/shipments/load-1",
    );
  });

  it("renders no link for a stop without a load id", () => {
    harness.stops = [stop({ id: "stop-2", loadId: "" })];
    render(
      <MemoryRouter initialEntries={["/trips/show/trip-1"]}>
        <TripStopsTimeline tripId="trip-1" />
      </MemoryRouter>,
    );

    expect(screen.queryByTestId("stop-load-link-stop-2")).not.toBeInTheDocument();
  });
});
