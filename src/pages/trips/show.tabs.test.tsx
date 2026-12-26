import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TripShow } from "@/pages/trips/show";

const mockRefetch = vi.fn();

const mockQueryResult: {
  data?: {
    data: {
      id: string;
      number: number;
      name: string;
      status: string;
      truckNumber: string;
      totalDistance: number;
      plannedDistanceMiles: number | null;
      actualDistanceMiles: number | null;
      loadedMiles: number | null;
      emptyMiles: number | null;
      dispatchedAt: string | null;
      completedAt: string | null;
      cancelledAt: string | null;
      createdAt: string;
    };
  };
  error?: { message: string };
  isError: boolean;
  isLoading: boolean;
  refetch: typeof mockRefetch;
} = {
  isError: false,
  isLoading: false,
  refetch: mockRefetch,
};

vi.mock("@refinedev/core", () => ({
  useCan: () => ({ data: { can: true } }),
  useShow: () => ({ queryResult: mockQueryResult }),
}));

vi.mock("@refinedev/antd", () => ({
  Show: ({ children, title }: { children: ReactNode; title?: ReactNode }) => (
    <div>
      <div data-testid="show-header">{title}</div>
      {children}
    </div>
  ),
  TextField: ({ value }: { value: unknown }) => <span>{String(value)}</span>,
}));

vi.mock("@/components/trips/show/TripStopsTimeline", () => ({
  TripStopsTimeline: ({ tripId }: { tripId: string }) => (
    <div data-testid="mock-stops-timeline">Stops Timeline for {tripId}</div>
  ),
}));

vi.mock("@/components/trips/show/TripRouteMapPanel", () => ({
  TripRouteMapPanel: ({ trip: { id: tripId } }: { trip: { id: string } }) => (
    <div data-testid="mock-trip-route-map">Route map for {tripId}</div>
  ),
}));

vi.mock("@/components/trips/show/TripDriverAssignments", () => ({
  TripDriverAssignments: ({ tripId }: { tripId: string }) => (
    <div data-testid="mock-driver-assignments">Driver Assignments for {tripId}</div>
  ),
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
    mockQueryResult.isError = false;
    mockQueryResult.isLoading = false;
    delete mockQueryResult.error;
    mockQueryResult.data = {
      data: {
        id: "trip-789",
        number: 4001,
        name: "Coast Express",
        status: "dispatched",
        truckNumber: "TRK-99",
        totalDistance: 750,
        plannedDistanceMiles: 750,
        actualDistanceMiles: 742,
        loadedMiles: 700,
        emptyMiles: 42,
        dispatchedAt: "2026-10-04T01:00:00Z",
        completedAt: null,
        cancelledAt: null,
        createdAt: "2026-10-03T10:00:00Z",
      },
    };
  });

  it("renders the shipment-style trip header and mileage summary", () => {
    renderPage();

    expect(screen.getByTestId("trip-detail-header")).toHaveTextContent(
      "Coast Express #4001",
    );
    expect(screen.getByTestId("trip-detail-header")).toHaveTextContent("TRK-99");
    expect(screen.getByTestId("trip-mileage-summary")).toBeInTheDocument();
  });

  it("opens the overview tab by default and switches to Stops and Driver tabs", () => {
    renderPage();

    // Cùng màn đơn hàng: tab Tổng quan mở trước.
    expect(screen.getByTestId("trip-overview-panel")).toBeInTheDocument();
    expect(screen.queryByTestId("mock-stops-timeline")).not.toBeInTheDocument();
    expect(screen.queryByTestId("mock-trip-route-map")).not.toBeInTheDocument();
    expect(screen.queryByTestId("mock-driver-assignments")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Lộ trình & Điểm dừng" }));
    expect(screen.getByTestId("mock-stops-timeline")).toHaveTextContent("trip-789");
    expect(screen.getByTestId("mock-trip-route-map")).toHaveTextContent("trip-789");

    fireEvent.click(screen.getByRole("tab", { name: "Phân công tài xế" }));
    expect(screen.getByTestId("mock-driver-assignments")).toHaveTextContent(
      "trip-789",
    );
  });

  it("renders error alert with retry button when query fails", () => {
    mockQueryResult.isError = true;
    mockQueryResult.error = { message: "Server connection failed" };
    delete mockQueryResult.data;

    renderPage();

    expect(screen.getByText("Server connection failed")).toBeInTheDocument();
    const retryBtn = screen.getByRole("button", { name: /Thử lại|Retry/i });
    fireEvent.click(retryBtn);

    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });
});
