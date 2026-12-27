/** Bố cục trang chi tiết chuyến: một trang liền, không còn tab; phân công tài xế mở trong ngăn. */
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TripShow } from "@/pages/trips/show";

const refetch = vi.fn();
const trip = {
  id: "trip-789", number: 4001, name: "Coast Express", status: "ACTIVE", version: 1,
  truckNumber: "TRK-99", totalDistance: 750, plannedDistanceMiles: 750, actualDistanceMiles: 742,
};
let queryResult: Record<string, unknown>;

vi.mock("@refinedev/core", () => ({
  useCan: () => ({ data: { can: true } }),
  useShow: () => ({ queryResult }),
}));
vi.mock("@/hooks/trips/useTripDetail", () => ({
  useTripDetail: () => ({
    canExecute: true,
    drivers: { canOpen: false, isError: false, isLoading: false, main: undefined, others: [], phone: undefined },
    etas: [], isRecording: false, loadCount: 0, loads: [], loadsError: false, loadsLoading: false,
    recordStop: vi.fn(), stops: [], stopsError: false, stopsLoading: false, truck: undefined,
  }),
}));
vi.mock("@/components/trips/show/TripStopsTimeline", () => ({
  TripStopsTimeline: ({ tripId }: { tripId: string }) => <div>Điểm dừng của {tripId}</div>,
}));
vi.mock("@/components/trips/show/TripRouteMapPanel", () => ({
  TripRouteMapPanel: ({ trip: { id } }: { trip: { id: string } }): ReactNode => <div>Bản đồ của {id}</div>,
}));
vi.mock("@/components/trips/show/TripDriverAssignments", () => ({
  TripDriverAssignments: ({ tripId }: { tripId: string }) => <div>Phân công của {tripId}</div>,
}));

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/trips/show/trip-789"]}>
      <TripShow />
    </MemoryRouter>,
  );

describe("TripShow Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryResult = { data: { data: trip }, error: null, isError: false, isFetching: false, isLoading: false, refetch };
  });

  it("shows the trip number, name, truck and mileage", () => {
    renderPage();

    expect(screen.getByRole("heading", { name: "Chuyến 4001" })).toBeInTheDocument();
    expect(screen.getByText(/Coast Express/)).toBeInTheDocument();
    expect(screen.getByText("TRK-99")).toBeInTheDocument();
    expect(screen.getByTestId("trip-figures")).toHaveTextContent("Km thực tế1.194,1 km");
  });

  it("shows the map and stops at once, and opens the driver assignments in a drawer", () => {
    renderPage();

    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    expect(screen.getByText("Bản đồ của trip-789")).toBeInTheDocument();
    expect(screen.getByText("Điểm dừng của trip-789")).toBeInTheDocument();
    expect(screen.queryByText("Phân công của trip-789")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Phân công tài xế/ }));
    expect(screen.getByText("Phân công của trip-789")).toBeInTheDocument();
  });

  it("renders error state with retry button when query fails", () => {
    queryResult = { ...queryResult, data: undefined, error: { message: "Server connection failed" }, isError: true };
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: /Thử lại/ }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
