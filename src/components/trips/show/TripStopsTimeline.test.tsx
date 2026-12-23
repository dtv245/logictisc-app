import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { TripEtaView } from "@/types/trips/tripPlanning.types";
import type { TripStopExecution } from "@/types/trips/trips.types";

const harness = vi.hoisted(() => ({
  stops: [] as TripStopExecution[],
  eta: undefined as TripEtaView | undefined,
  attachLoad: vi.fn(),
  detachLoad: vi.fn(),
  reorderStops: vi.fn(),
  refetch: vi.fn(),
  etaRefetch: vi.fn(),
}));

vi.mock("@refinedev/core", () => ({
  useCustom: () => ({
    data: { data: { items: [{ id: "load-9", number: 909, name: "Hàng lạnh", status: "draft" }] } },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/hooks/trips/useTripStopActions", () => ({
  useTripStopActions: () => ({
    stops: harness.stops,
    isLoading: false,
    isError: false,
    error: null,
    refetch: harness.refetch,
    isSubmitting: false,
    canExecute: true,
    permissionLoading: false,
    executeTransition: vi.fn(),
  }),
}));

vi.mock("@/hooks/trips/useTripPlanning", () => ({
  useTripPlanningActions: () => ({
    attachLoad: harness.attachLoad,
    detachLoad: harness.detachLoad,
    reorderStops: harness.reorderStops,
    isSubmitting: false,
  }),
  useTripEta: () => ({
    data: harness.eta,
    isLoading: false,
    isError: false,
    error: null,
    refetch: harness.etaRefetch,
  }),
}));

vi.mock("@/components/trips/show/TripStopActions", () => ({
  TripStopActions: () => null,
}));

import { TripStopsTimeline } from "@/components/trips/show/TripStopsTimeline";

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

describe("TripStopsTimeline", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    harness.stops = [];
    harness.eta = undefined;
    harness.attachLoad.mockResolvedValue({ tripId: "trip-1", tripVersion: 4, stops: [] });
    harness.detachLoad.mockResolvedValue({ tripId: "trip-1", tripVersion: 4, stops: [] });
    harness.reorderStops.mockResolvedValue({ tripId: "trip-1", tripVersion: 4, stops: [] });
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
      "/loads/show/load-1",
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

  it("renders stop ETA, late badge, and ETA limitations banner", () => {
    harness.stops = [stop({ id: "stop-1" })];
    harness.eta = {
      tripId: "trip-1",
      tripStatus: "dispatched",
      computedAt: "2026-12-20T08:00:00Z",
      serviceMinutesPerStop: 30,
      limitations: ["ROUTING_ESTIMATE_ONLY"],
      stops: [
        {
          stopId: "stop-1",
          loadId: "load-1",
          type: "PICKUP",
          order: 1,
          status: "PENDING",
          etaSource: "ROUTED",
          eta: "2026-12-20T10:30:00Z",
          lateMinutes: 25,
        },
      ],
    };

    render(
      <MemoryRouter initialEntries={["/trips/show/trip-1"]}>
        <TripStopsTimeline tripId="trip-1" tripStatus="dispatched" tripVersion={3} />
      </MemoryRouter>,
    );

    expect(screen.getByTestId("trip-eta-limitations")).toBeInTheDocument();
    expect(screen.getByText(/25/)).toBeInTheDocument();
  });

  it("attaches a load from the inline planning bar", async () => {
    const onTripMutated = vi.fn();
    harness.stops = [];

    render(
      <MemoryRouter initialEntries={["/trips/show/trip-1"]}>
        <TripStopsTimeline
          tripId="trip-1"
          tripStatus="draft"
          tripVersion={3}
          onTripMutated={onTripMutated}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByTestId("trip-attach-load-toggle"));
    const select = screen.getByTestId("trip-attach-load-select");
    fireEvent.mouseDown(select.querySelector(".ant-select-selector") as HTMLElement);
    fireEvent.click(await screen.findByText("#909 · Hàng lạnh"));
    fireEvent.click(screen.getByTestId("trip-attach-load-submit"));

    await waitFor(() => {
      expect(harness.attachLoad).toHaveBeenCalledWith("trip-1", {
        loadId: "load-9",
        expectedVersion: 3,
      });
      expect(onTripMutated).toHaveBeenCalled();
    });
  });

  it("reorders stops and validates pickup before delivery", async () => {
    harness.stops = [
      stop({ id: "s1", order: 1, type: "PICKUP", loadId: "load-1" }),
      stop({ id: "s2", order: 2, type: "PICKUP", loadId: "load-2" }),
      stop({ id: "s3", order: 3, type: "DELIVERY", loadId: "load-1" }),
    ];

    render(
      <MemoryRouter initialEntries={["/trips/show/trip-1"]}>
        <TripStopsTimeline tripId="trip-1" tripStatus="draft" tripVersion={3} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByTestId("trip-stop-reorder-btn"));
    // Đưa s2 lên vị trí đầu -> [s2, s1, s3] (hợp lệ)
    fireEvent.click(screen.getByTestId("trip-stop-move-up-1"));
    expect(screen.queryByTestId("trip-stop-order-invalid")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("trip-stop-order-save"));
    await waitFor(() => {
      expect(harness.reorderStops).toHaveBeenCalledWith("trip-1", {
        stopIds: ["s2", "s1", "s3"],
        expectedVersion: 3,
      });
    });
  });
});
