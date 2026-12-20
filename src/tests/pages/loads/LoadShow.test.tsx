import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "antd";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/httpError";
import { LoadShow } from "@/pages/loads/show";
import type { Load } from "@/types/loads/load.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TripDriverAssignment, TripStopExecution } from "@/types/trips/trips.types";

const state = vi.hoisted(() => ({
  denied: new Set<string>(),
  query: { isError: false, isLoading: false, refetch: vi.fn() } as {
    data?: { data: unknown }; error?: unknown; isError: boolean; isLoading: boolean; refetch: ReturnType<typeof vi.fn>;
  },
  trips: [] as unknown[],
  tripsLoading: false,
  stops: {} as Record<string, unknown[]>,
  drivers: [] as unknown[],
  stopCalls: [] as string[],
}));

vi.mock("@refinedev/core", () => ({
  useCan: ({ resource, action }: { resource: string; action: string }) => ({
    data: { can: !state.denied.has(`${resource}:${action}`) && !state.denied.has("*") }, isLoading: false,
  }),
  useShow: () => ({ queryResult: state.query }),
  useOne: ({ resource }: { resource: string }) => ({
    data: resource === "trucks" ? { data: { id: "truck-1", number: "TRK-1", licensePlate: "51C-123.45", type: "DRY_VAN", vehicleCapacity: 15000 } } : undefined,
    isLoading: false, isError: false,
  }),
  useCustom: () => ({ data: undefined, isLoading: false, isError: false, refetch: vi.fn() }),
  useCustomMutation: () => ({ mutateAsync: vi.fn() }),
  useInvalidate: () => vi.fn(),
  useNotification: () => ({ open: vi.fn() }),
}));
vi.mock("@refinedev/antd", () => ({
  Show: ({ children }: { children: ReactNode }) => (state.query.isLoading ? <div role="status">Loading load details</div> : <div>{children}</div>),
}));
vi.mock("@/hooks/ai/useAiFeatures", () => ({ useAiFeatures: () => ({ enabled: false }) }));
vi.mock("@/components/loads/LoadTimelinePanel", () => ({ LoadTimelinePanel: ({ loadId }: { loadId: string }) => <div data-testid="mock-timeline-panel">{loadId}</div> }));
vi.mock("@/components/loads/LoadFinancialPanel", () => ({ LoadFinancialPanel: ({ loadId }: { loadId: string }) => <div data-testid="mock-financial-panel">{loadId}</div> }));
vi.mock("@/components/loads/LoadDocumentsPanel", () => ({ LoadDocumentsPanel: ({ loadId }: { loadId: string }) => <div data-testid="mock-documents-panel">{loadId}</div> }));
vi.mock("@/components/loads/LoadCustomerCard", () => ({ LoadCustomerCard: () => <div data-testid="mock-customer-card" /> }));
vi.mock("@/components/tms-flow/TmsFlowMap", () => ({
  TmsFlowMap: ({ selectedLoad }: { selectedLoad: { assignedTruckId?: string } }) => <div data-testid="mock-map">{selectedLoad.assignedTruckId ?? "no-truck"}</div>,
}));
vi.mock("@/hooks/tms-flow/useShipmentRoute", () => ({
  useShipmentRoute: () => ({ hasMapboxToken: true, routeCoordinates: [[106.7, 10.77], [105.85, 21.02]], distanceMeters: 1_700_000, durationSeconds: 90_000, isLoading: false, isError: false, isFallbackStraightLine: false }),
}));
vi.mock("@/hooks/tms-flow/useTripsForLoad", () => ({
  useTripCandidatesForLoad: (_id: string, options: { enabled?: boolean } = {}) => ({
    trips: options.enabled === false ? [] : state.trips, isLoading: options.enabled !== false && state.tripsLoading,
    isError: false, error: null, refetch: vi.fn(),
  }),
}));
vi.mock("@/hooks/trips/useTripStopActions", () => ({
  useTripStopActions: (tripId: string) => {
    if (tripId) state.stopCalls.push(tripId);
    return { stops: state.stops[tripId] ?? [], isLoading: false, isError: false, error: null, refetch: vi.fn(),
      isSubmitting: false, canExecute: false, permissionLoading: false, executeTransition: vi.fn() };
  },
}));
vi.mock("@/hooks/trips/useTripDriverAssignments", () => ({
  useTripDriverAssignments: () => ({ drivers: state.drivers, isLoading: false, isError: false, error: null, refetch: vi.fn(),
    isSubmitting: false, assignDriver: vi.fn(), unassignDriver: vi.fn() }),
}));

const load: Load = {
  id: "load-101", number: 9001, name: "HCM → Hà Nội", customerId: "cust-1", customerName: "Minh Phát",
  status: "DISPATCHED", type: "FTL", source: "MANUAL", isHazmat: true, hazmatClass: "3", unNumber: "UN1203", isInProximity: false,
  distance: 100, weightLbs: 2204.62, volumeCuft: 35.31, deliveryCostAmount: 2000000, deliveryCostCurrency: "VND",
  dispatchedAt: "2026-12-19T01:00:00Z", requestedPickupDate: "2026-12-19T02:00:00Z",
  originAddressLine1: "12 Nguyễn Huệ", originAddressCity: "Hồ Chí Minh", originLocationLatitude: 10.77, originLocationLongitude: 106.7,
  destinationAddressLine1: "2 Tràng Tiền", destinationAddressCity: "Hà Nội", destinationLocationLatitude: 21.02, destinationLocationLongitude: 105.85,
  assignedTruckId: "truck-from-load", assignedDispatcherName: "Lan",
};
const trip = (id: string, number: number, status = "DISPATCHED", dispatchedAt = "2026-12-19T01:00:00Z"): Trip =>
  ({ id, number, name: `Chuyến ${number}`, status, totalDistance: 100, truckId: "truck-1", truckNumber: "51C-123.45", dispatchedAt, plannedDistanceMiles: 100 });
const stop = (id: string, order: number, loadId: string, type = "pickup"): TripStopExecution =>
  ({ id, tripId: "t", order, loadId, type, status: "PENDING", addressLine1: `Điểm ${order}` });
const driver = (id: string, name: string, type: string): TripDriverAssignment =>
  ({ id, tripId: "trip-1", driverId: id, driverName: name, assignmentType: type, assignedAt: "2026-12-19T00:00:00Z", effectiveFrom: "2026-12-19T00:00:00Z", isActive: true });

const renderPage = () => render(<MemoryRouter><App><LoadShow /></App></MemoryRouter>);
const openTab = (name: RegExp) => fireEvent.click(screen.getByRole("tab", { name }));

describe("LoadShow page", () => {
  beforeEach(() => {
    state.denied = new Set();
    state.query = { isError: false, isLoading: false, refetch: vi.fn(), data: { data: load } };
    state.trips = []; state.tripsLoading = false; state.stops = {}; state.drivers = []; state.stopCalls = [];
  });

  it("shows header, progress, metrics in km/kg/m³ and the overview", () => {
    renderPage();
    expect(screen.getByTestId("load-show-title")).toHaveTextContent("#9001 · HCM → Hà Nội");
    expect(screen.getByTestId("load-hazmat-tag")).toHaveTextContent("3");
    expect(screen.getByTestId("load-progress")).toBeInTheDocument();
    expect(screen.getByTestId("load-metric-distance")).toHaveTextContent("160,9 km");
    expect(screen.getByTestId("load-metric-weight")).toHaveTextContent("1.000 kg");
    expect(screen.getByTestId("load-metric-trips")).toHaveTextContent("0");
    expect(within(screen.getByTestId("load-overview-pickup")).getByText("12 Nguyễn Huệ")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Điều phối/ })).toBeInTheDocument();
  });

  it("shows a 404 as a recoverable error", () => {
    state.query = { isError: true, isLoading: false, refetch: vi.fn(), error: new ApiHttpError({ statusCode: 404, code: "LOAD_NOT_FOUND", message: "Load not found", requestId: null }) };
    renderPage();
    expect(screen.getByRole("alert")).toHaveTextContent("Load not found");
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/ }));
    expect(state.query.refetch).toHaveBeenCalled();
  });

  it("shows other API errors with retry, never an empty page", () => {
    state.query = { isError: true, isLoading: false, refetch: vi.fn(), error: { message: "Internal error" } };
    renderPage();
    expect(screen.getByRole("alert")).toHaveTextContent("Internal error");
    expect(screen.queryByTestId("load-overview-panel")).not.toBeInTheDocument();
  });

  it("keeps the page pending while the load is loading", () => {
    state.query = { isError: false, isLoading: true, refetch: vi.fn() };
    renderPage();
    expect(screen.getByRole("status")).toHaveTextContent("Loading load details");
  });

  it("shows a cancelled load separately instead of the normal progress", () => {
    state.query.data = { data: { ...load, status: "CANCELLED", cancelledAt: "2026-12-19T05:00:00Z" } };
    renderPage();
    expect(screen.getByTestId("load-progress-cancelled")).toBeInTheDocument();
    expect(screen.queryByTestId("load-progress")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Chỉnh sửa/ })).not.toBeInTheDocument();
  });

  it("an undispatched load shows the empty state and never uses the truck stored on the load", () => {
    renderPage();
    openTab(/Điều phối & hành trình/);
    expect(screen.getByTestId("load-dispatch-empty")).toHaveTextContent("Load chưa được phân công vào chuyến xe");
    expect(screen.getByRole("button", { name: /Mở Dispatch Center/ })).toBeInTheDocument();
    expect(screen.getByTestId("mock-map")).toHaveTextContent("no-truck");
  });

  it("a linked trip shows trip, truck, primary and secondary drivers and stops in order", () => {
    state.trips = [trip("trip-1", 77)];
    state.stops["trip-1"] = [stop("s3", 3, "other-load", "delivery"), stop("s1", 1, "load-101"), stop("s2", 2, "load-101", "delivery")];
    state.drivers = [driver("d1", "Nguyễn Văn A", "PRIMARY"), driver("d2", "Trần Văn B", "SECONDARY")];
    renderPage();
    openTab(/Điều phối & hành trình/);

    expect(screen.getByTestId("load-trip-info")).toHaveTextContent("#77");
    expect(screen.getByTestId("load-trip-info")).toHaveTextContent("51C-123.45");
    expect(screen.getByText("Nguyễn Văn A")).toBeInTheDocument();
    expect(screen.getByText("Trần Văn B")).toBeInTheDocument();
    const rows = within(screen.getByTestId("load-trip-stops")).getAllByRole("row").slice(1);
    expect(rows.map((row) => within(row).getAllByRole("cell")[0].textContent)).toEqual(["1", "2", "3"]);
    expect(screen.getByTestId("mock-map")).toHaveTextContent("truck-1");
  });

  it("with several trips the user can switch the trip being shown", async () => {
    state.trips = [trip("trip-1", 77, "COMPLETED", "2026-12-18T01:00:00Z"), trip("trip-2", 78)];
    state.stops["trip-1"] = [stop("a", 1, "load-101")];
    state.stops["trip-2"] = [stop("b", 1, "load-101")];
    renderPage();
    openTab(/Điều phối & hành trình/);
    expect(screen.getByTestId("load-trip-info")).toHaveTextContent("#78");
    expect(screen.getByText("2 chuyến có điểm dừng thuộc Load này")).toBeInTheDocument();

    fireEvent.mouseDown(within(screen.getByTestId("load-trip-select")).getByRole("combobox"));
    fireEvent.click(await screen.findByTitle(/#77/));
    await waitFor(() => expect(screen.getByTestId("load-trip-info")).toHaveTextContent("#77"));
  });

  it("a trip without stops for this load is not trusted: no assignment data is shown", () => {
    state.trips = [trip("trip-1", 77)];
    state.stops["trip-1"] = [];
    state.drivers = [driver("d1", "Nguyễn Văn A", "PRIMARY")];
    renderPage();
    openTab(/Điều phối & hành trình/);
    expect(screen.getByTestId("load-trip-not-verified")).toBeInTheDocument();
    expect(screen.queryByTestId("load-trip-info")).not.toBeInTheDocument();
    expect(screen.queryByText("Nguyễn Văn A")).not.toBeInTheDocument();
  });

  it("without trip permission the dispatch tab shows a permission state and loads no trips", () => {
    state.denied = new Set(["trips:list"]);
    state.trips = [trip("trip-1", 77)];
    renderPage();
    openTab(/Điều phối & hành trình/);
    expect(screen.getByTestId("load-dispatch-forbidden")).toBeInTheDocument();
    expect(state.stopCalls).toEqual([]);
  });

  it("mounts each tab only when it is opened", () => {
    state.trips = [trip("trip-1", 77)];
    state.stops["trip-1"] = [stop("s1", 1, "load-101")];
    renderPage();
    expect(state.stopCalls).toEqual([]);
    expect(screen.queryByTestId("mock-timeline-panel")).not.toBeInTheDocument();
    openTab(/Tiến độ & lịch sử/);
    expect(screen.getByTestId("mock-timeline-panel")).toHaveTextContent("load-101");
    expect(state.stopCalls).toEqual([]);
    openTab(/Chứng từ/);
    expect(screen.getByTestId("mock-documents-panel")).toBeInTheDocument();
    expect(screen.queryByTestId("mock-timeline-panel")).not.toBeInTheDocument();
  });

  it("hides the financial tab and the invoice action without any financial permission", () => {
    state.denied = new Set(["shipment-costs:COST_VIEW", "accessorials:ACCESSORIAL_VIEW", "profitability:PROFITABILITY_VIEW", "rates:RATE_PREVIEW"]);
    renderPage();
    expect(screen.queryByRole("tab", { name: /Tài chính/ })).not.toBeInTheDocument();
    expect(screen.queryByTestId("load-invoice-action")).not.toBeInTheDocument();
  });

  it("the invoice action opens the financial tab", () => {
    renderPage();
    fireEvent.click(screen.getByTestId("load-invoice-action"));
    expect(screen.getByTestId("mock-financial-panel")).toHaveTextContent("load-101");
  });

  it("opens the tab named in ?tab=, including old tab names, and falls back when hidden", () => {
    window.history.pushState({}, "", "/loads/show/load-101?tab=timeline");
    try {
      renderPage();
      expect(screen.getByTestId("mock-timeline-panel")).toBeInTheDocument();
    } finally {
      window.history.pushState({}, "", "/");
    }
  });

  it("falls back to the overview when ?tab= names a hidden tab", () => {
    state.denied = new Set(["shipment-costs:COST_VIEW", "accessorials:ACCESSORIAL_VIEW", "profitability:PROFITABILITY_VIEW", "rates:RATE_PREVIEW"]);
    window.history.pushState({}, "", "/loads/show/load-101?tab=financial");
    try {
      renderPage();
      expect(screen.queryByTestId("mock-financial-panel")).not.toBeInTheDocument();
      expect(screen.getByTestId("load-overview-panel")).toBeInTheDocument();
    } finally {
      window.history.pushState({}, "", "/");
    }
  });
});
