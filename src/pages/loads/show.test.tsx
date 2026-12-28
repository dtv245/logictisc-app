import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "antd";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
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
  tripsError: false,
  stops: {} as Record<string, unknown[]>,
  drivers: [] as unknown[],
  stopCalls: [] as string[],
  ai: false,
  /** Dữ liệu GET theo url cho useCustom (ETA, sự cố, danh sách chuyến, dòng hàng). */
  custom: {} as Record<string, unknown>,
  mutate: vi.fn(),
  providerCustom: vi.fn(),
}));

vi.mock("@refinedev/core", () => ({
  useCan: ({ resource, action }: { resource: string; action: string }) => ({
    data: { can: !state.denied.has(`${resource}:${action}`) && !state.denied.has("*") }, isLoading: false,
  }),
  useShow: () => ({ queryResult: state.query }),
  useOne: ({ resource }: { resource: string }) => ({
    data: resource === "customers" ? { data: { id: "cust-1", name: "Minh Phát", contactName: "Lê Thu Hà", contactPhone: "0909 123 456" } } : undefined,
    isLoading: false, isError: false,
  }),
  useCustom: ({ url, queryOptions }: { url: string; queryOptions?: { enabled?: boolean } }) => ({
    data: queryOptions?.enabled !== false && url in state.custom ? { data: state.custom[url] } : undefined,
    isLoading: false, isError: false, refetch: vi.fn(),
  }),
  useCustomMutation: () => ({ mutateAsync: state.mutate }),
  useUpdate: () => ({ mutateAsync: vi.fn(), isLoading: false }),
  useDataProvider: () => () => ({ custom: state.providerCustom }),
  useInvalidate: () => vi.fn(),
}));
vi.mock("@/hooks/auth/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "tenant-1" } }) }));
vi.mock("@/hooks/ai/useAiFeatures", () => ({ useAiFeatures: () => ({ enabled: state.ai }) }));
vi.mock("@/hooks/ai/useLoadsAiOverview", () => ({ useLoadsAiOverview: () => ({ getOverview: () => undefined }) }));
vi.mock("@/hooks/ai/useLoadAiGaps", () => ({ useLoadAiGaps: () => ({ activeGaps: [], refetch: vi.fn() }) }));
vi.mock("@/hooks/loads/useLoadItems", () => ({ useLoadItems: () => ({ data: { items: [{ quantity: 8 }] } }) }));
vi.mock("@/components/loads/show/LoadItemsCard", () => ({ LoadItemsCard: () => <div data-testid="mock-items" /> }));
vi.mock("@/components/loads/show/LoadEventsCard", () => ({ LoadEventsCard: ({ loadId }: { loadId: string }) => <div data-testid="mock-events" id="load-events">{loadId}</div> }));
vi.mock("@/components/loads/show/LoadDocumentsPanel", () => ({ LoadDocumentsPanel: ({ loadId }: { loadId: string }) => <div data-testid="mock-documents">{loadId}</div> }));
vi.mock("@/components/loads/show/LoadLarkCard", () => ({ LoadLarkCard: () => <div data-testid="mock-lark" /> }));
vi.mock("@/components/loads/finance/LoadFinancialPanel", () => ({ LoadFinancialPanel: ({ loadId }: { loadId: string }) => <div data-testid="mock-financial-panel">{loadId}</div> }));
vi.mock("@/components/loads/LoadRoute", () => ({
  LoadRoute: ({ children, truckId }: { children: ReactNode; truckId?: string | null }) => <div><span data-testid="mock-map">{truckId ?? "no-truck"}</span>{children}</div>,
}));
vi.mock("@/hooks/tms-flow/useTripsForLoad", () => ({
  useTripCandidatesForLoad: (_id: string, options: { enabled?: boolean } = {}) => ({
    trips: options.enabled === false ? [] : state.trips, isLoading: false, isError: state.tripsError, error: null, refetch: vi.fn(),
  }),
}));
vi.mock("@/hooks/trips/useTripStops", () => ({
  useTripStops: (tripId?: string) => {
    if (tripId) state.stopCalls.push(tripId);
    return { stops: state.stops[tripId ?? ""] ?? [], isLoading: false, isError: false, error: null, refetch: vi.fn() };
  },
}));
vi.mock("@/hooks/trips/useTripDriverAssignments", () => ({
  useTripDriverAssignments: (tripId: string) => ({ drivers: tripId ? state.drivers : [], isLoading: false, isError: false, error: null }),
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
  ({ id, number, name: `Chuyến ${number}`, status, totalDistance: 100, truckId: "truck-1", truckNumber: "51C-123.45", dispatchedAt, plannedDistanceMiles: 100, version: 7 });
const stop = (id: string, order: number, loadId: string, type = "pickup"): TripStopExecution =>
  ({ id, tripId: "t", order, loadId, type, status: "PENDING", addressLine1: `Điểm ${order}` });
const driver = (id: string, name: string, type: string): TripDriverAssignment =>
  ({ id, tripId: "trip-1", driverId: id, driverName: name, assignmentType: type, assignedAt: "2026-12-19T00:00:00Z", effectiveFrom: "2026-12-19T00:00:00Z", isActive: true });

const Address = () => { const { pathname, search } = useLocation(); return <output data-testid="address">{pathname + search}</output>; };
const renderPage = (address = "/loads/show/load-101") =>
  render(<MemoryRouter initialEntries={[address]}><App><LoadShow /></App></MemoryRouter>);

describe("LoadShow page", () => {
  beforeEach(() => {
    state.denied = new Set();
    state.query = { isError: false, isLoading: false, refetch: vi.fn(), data: { data: load } };
    state.trips = []; state.tripsError = false; state.stops = {}; state.drivers = []; state.stopCalls = [];
    state.ai = false;
    state.custom = {};
    state.mutate = vi.fn().mockResolvedValue({ data: {} });
    state.providerCustom = vi.fn().mockResolvedValue({ data: {} });
  });

  it("shows the order number, its facts in km, kg and m³, and the steps", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Đơn 9001" })).toBeInTheDocument();
    const facts = screen.getByTestId("load-facts");
    expect(facts).toHaveTextContent("161 km");
    expect(facts).toHaveTextContent("8 kiện, 1.000 kg, 1 m³");
    expect(facts).toHaveTextContent("Hồ Chí Minh đến Hà Nội");
    expect(facts).toHaveTextContent("UN1203");
    expect(screen.getByTestId("load-progress")).toHaveTextContent(/Tạo đơn.*Gán chuyến.*Lấy hàng.*Giao hàng.*Hoàn tất/);
    expect(screen.getByRole("link", { name: /In giấy vận tải/ })).toHaveAttribute("href", expect.stringContaining("load-101"));
  });

  it("shows a 404 as a recoverable error", () => {
    state.query = { isError: true, isLoading: false, refetch: vi.fn(), error: new ApiHttpError({ statusCode: 404, code: "LOAD_NOT_FOUND", message: "Load not found", requestId: null }) };
    renderPage();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/ }));
    expect(state.query.refetch).toHaveBeenCalled();
  });

  it("shows other API errors with retry, never an empty page", () => {
    state.query = { isError: true, isLoading: false, refetch: vi.fn(), error: { message: "Internal error" } };
    renderPage();
    expect(screen.getByRole("alert")).toHaveTextContent("Internal error");
    expect(screen.queryByTestId("load-show-page")).not.toBeInTheDocument();
  });

  it("says the order is off limits when the backend refuses it", () => {
    state.query = { isError: true, isLoading: false, refetch: vi.fn(), error: new ApiHttpError({ statusCode: 403, code: "FORBIDDEN", message: "Forbidden", requestId: null }) };
    renderPage();
    expect(screen.queryByRole("button", { name: /Thử lại/ })).not.toBeInTheDocument();
    expect(screen.queryByTestId("load-show-page")).not.toBeInTheDocument();
  });

  it("keeps the page pending while the order is loading", () => {
    state.query = { isError: false, isLoading: true, refetch: vi.fn() };
    renderPage();
    expect(document.querySelector(".ant-skeleton")).not.toBeNull();
    expect(screen.queryByTestId("load-show-page")).not.toBeInTheDocument();
  });

  it("shows a cancelled order separately instead of the normal steps", () => {
    state.query.data = { data: { ...load, status: "CANCELLED", cancelledAt: "2026-12-19T05:00:00Z" } };
    renderPage();
    expect(screen.getByTestId("load-progress-cancelled")).toBeInTheDocument();
    expect(screen.queryByTestId("load-progress")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Sửa" })).not.toBeInTheDocument();
  });

  it("offers editing only while the order is open and the user may edit", () => {
    const { unmount } = renderPage();
    expect(screen.getByRole("link", { name: /Sửa/ })).toBeInTheDocument();
    unmount();
    state.denied = new Set(["loads:edit"]);
    renderPage();
    expect(screen.queryByRole("link", { name: /Sửa/ })).not.toBeInTheDocument();
    expect(screen.queryByTestId("load-exception-report")).not.toBeInTheDocument();
  });

  it("an order without a trip never shows the truck stored on the order", () => {
    renderPage();
    expect(screen.getByTestId("load-related")).toHaveTextContent("Đơn chưa nằm trong chuyến nào.");
    expect(screen.getByTestId("mock-map")).toHaveTextContent("no-truck");
  });

  it("a linked trip shows the trip, its truck and its main driver", () => {
    state.trips = [trip("trip-1", 77)];
    state.stops["trip-1"] = [stop("s1", 1, "load-101"), stop("s2", 2, "load-101", "delivery")];
    state.drivers = [driver("d2", "Trần Văn B", "SECONDARY"), driver("d1", "Nguyễn Văn A", "PRIMARY")];
    renderPage();
    expect(screen.getByTestId("load-trip-row")).toHaveTextContent("Chuyến 77");
    expect(screen.getByTestId("load-trip-row")).toHaveTextContent("51C-123.45, Nguyễn Văn A");
    expect(screen.getByTestId("load-facts")).toHaveTextContent("51C-123.45, Nguyễn Văn A");
    expect(screen.getByTestId("mock-map")).toHaveTextContent("truck-1");
    expect(screen.queryByTestId("load-attach-trip")).not.toBeInTheDocument();
  });

  it("lists every trip of the order, the open one first", () => {
    state.trips = [trip("trip-1", 77, "COMPLETED", "2026-12-18T01:00:00Z"), trip("trip-2", 78)];
    state.stops["trip-2"] = [stop("b", 1, "load-101")];
    renderPage();
    const rows = screen.getAllByTestId("load-trip-row");
    expect(rows[0]).toHaveTextContent("Chuyến 78");
    expect(rows[1]).toHaveTextContent("Chuyến 77");
  });

  it("a trip without stops for this order is not trusted: no truck, driver or detach", () => {
    state.trips = [trip("trip-1", 77)];
    state.stops["trip-1"] = [];
    state.drivers = [driver("d1", "Nguyễn Văn A", "PRIMARY")];
    renderPage();
    expect(screen.getByTestId("mock-map")).toHaveTextContent("no-truck");
    expect(screen.queryByText(/Nguyễn Văn A/)).not.toBeInTheDocument();
    expect(screen.queryByTestId("load-detach-trip")).not.toBeInTheDocument();
  });

  it("without trip permission it says so and reads no trip", () => {
    state.denied = new Set(["trips:list"]);
    state.trips = [trip("trip-1", 77)];
    renderPage();
    expect(screen.getByTestId("load-related")).toHaveTextContent("Bạn không có quyền xem chuyến xe.");
    expect(state.stopCalls).toEqual([]);
    expect(screen.queryByTestId("load-attach-trip")).not.toBeInTheDocument();
  });

  it("offers retry when trips cannot be read, and no attaching meanwhile", () => {
    state.tripsError = true;
    renderPage();
    expect(within(screen.getByTestId("load-related")).getByRole("button", { name: /Thử lại/ })).toBeInTheDocument();
    expect(screen.queryByTestId("load-attach-trip")).not.toBeInTheDocument();
  });

  it("an order without a trip can be put on an open trip", async () => {
    state.custom["/api/trips"] = { items: [trip("trip-9", 90, "PLANNED"), trip("trip-closed", 91, "COMPLETED")] };
    renderPage();
    const card = screen.getByTestId("load-attach-trip");
    fireEvent.mouseDown(within(card).getByRole("combobox"));
    expect(screen.queryByTitle(/^91/)).not.toBeInTheDocument();
    fireEvent.click(await screen.findByTitle(/^90/));
    fireEvent.click(within(card).getByTestId("load-attach-submit"));
    await waitFor(() => expect(state.mutate).toHaveBeenCalledWith(expect.objectContaining({
      url: "/api/trips/trip-9/loads", method: "post", values: { loadId: "load-101", expectedVersion: 7 },
    })));
  });

  it("does not offer a trip to a delivered order, nor without trip edit permission", () => {
    state.query.data = { data: { ...load, status: "DELIVERED" } };
    const { unmount } = renderPage();
    expect(screen.queryByTestId("load-attach-trip")).not.toBeInTheDocument();
    unmount();
    state.query.data = { data: load };
    state.denied = new Set(["trips:edit"]);
    renderPage();
    expect(screen.queryByTestId("load-attach-trip")).not.toBeInTheDocument();
  });

  it("blocks taking the order off once one of its stops has started", () => {
    state.trips = [trip("trip-1", 77)];
    state.stops["trip-1"] = [{ ...stop("s1", 1, "load-101"), status: "ARRIVED" }, stop("s2", 2, "load-101", "delivery")];
    renderPage();
    expect(screen.getByTestId("load-detach-trip")).toBeDisabled();
  });

  it("takes the order off the trip with the trip version while its stops are pending", async () => {
    state.trips = [trip("trip-1", 77)];
    state.stops["trip-1"] = [stop("s1", 1, "load-101"), stop("s2", 2, "load-101", "delivery")];
    renderPage();
    fireEvent.click(screen.getByTestId("load-detach-trip"));
    await waitFor(() => expect(document.querySelector(".ant-popconfirm .ant-btn-dangerous")).not.toBeNull());
    fireEvent.click(document.querySelector(".ant-popconfirm .ant-btn-dangerous") as HTMLElement);
    await waitFor(() => expect(state.providerCustom).toHaveBeenCalledWith(expect.objectContaining({
      url: "/api/trips/trip-1/loads/load-101", method: "delete", query: { expectedVersion: 7 },
    })));
  });

  it("shows the backend ETA with how late it is and what it leaves out", () => {
    state.trips = [trip("trip-1", 77)];
    state.stops["trip-1"] = [stop("s1", 1, "load-101"), stop("s2", 2, "load-101", "delivery")];
    state.custom["/api/loads/load-101/eta"] = {
      loadId: "load-101", tripId: "trip-1", available: true, computedAt: "2026-12-19T03:00:00Z",
      pickupEta: "2026-12-19T03:30:00Z", pickupEtaSource: "ROUTED", deliveryEta: "2026-12-21T09:00:00Z", deliveryEtaSource: "ROUTED",
      deliveryLateMinutes: 45, limitations: ["START_LOCATION_INFERRED"],
    };
    renderPage();
    const eta = screen.getByTestId("load-delivery-eta");
    expect(eta).toHaveTextContent("Trễ 45 phút");
    expect(eta).toHaveTextContent("Chưa có GPS xe");
  });

  it("lists incidents only when there are some, and reports a new one from the header", async () => {
    const { unmount } = renderPage();
    expect(screen.queryByTestId("load-exceptions")).not.toBeInTheDocument();
    unmount();
    state.custom["/api/loads/load-101/exceptions"] = [
      { id: "e1", loadId: "load-101", type: "DELAY", reason: "Kẹt xe cao tốc", occurredAt: "2026-12-19T04:00:00Z", resolved: false, createdAt: "2026-12-19T04:01:00Z", reportedByName: "Lan" },
    ];
    renderPage();
    expect(screen.getByTestId("load-exceptions")).toHaveTextContent("Kẹt xe cao tốc");
    fireEvent.click(screen.getByTestId("load-exception-report"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByTestId("load-exception-reason"), { target: { value: "Hàng bị móp 2 thùng" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Báo sự cố" }));
    await waitFor(() => expect(state.mutate).toHaveBeenCalledWith(expect.objectContaining({
      url: "/api/loads/load-101/exceptions", method: "post", values: { type: "DELAY", reason: "Hàng bị móp 2 thùng", occurredAt: null },
    })));
  });

  it("closes an incident with what was done about it", async () => {
    state.custom["/api/loads/load-101/exceptions"] = [
      { id: "e1", loadId: "load-101", type: "DELAY", reason: "Kẹt xe", occurredAt: "2026-12-19T04:00:00Z", resolved: false, createdAt: "2026-12-19T04:01:00Z" },
    ];
    renderPage();
    fireEvent.click(screen.getByTestId("load-exception-resolve-e1"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByRole("textbox"), { target: { value: "Đã đổi đường" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Xử lý xong" }));
    await waitFor(() => expect(state.mutate).toHaveBeenCalledWith(expect.objectContaining({
      url: "/api/loads/load-101/exceptions/e1/resolve", values: { resolution: "Đã đổi đường" },
    })));
  });

  it("shows only the freight charge, and no report, without any financial permission", () => {
    state.denied = new Set(["shipment-costs:COST_VIEW", "accessorials:ACCESSORIAL_VIEW", "profitability:PROFITABILITY_VIEW", "rates:RATE_PREVIEW"]);
    state.custom["/api/loads/load-101/financial-summary"] = { loadId: "load-101", currency: "VND", actualCost: 1_000_000 };
    renderPage("/loads/show/load-101?tab=financial");
    expect(screen.getByTestId("load-money")).toHaveTextContent("2.000.000");
    expect(screen.getByTestId("load-money")).not.toHaveTextContent("1.000.000");
    expect(screen.queryByTestId("load-open-finance")).not.toBeInTheDocument();
    expect(screen.queryByTestId("mock-financial-panel")).not.toBeInTheDocument();
  });

  it("shows backend cost and profit, and a dash for what the backend does not know", () => {
    state.custom["/api/loads/load-101/financial-summary"] = {
      loadId: "load-101", currency: "VND", actualRevenue: null, actualCost: 1_250_000,
      allocatedProfitMetric: { availability: "UNAVAILABLE", value: 5 }, contributionMarginMetric: { availability: "AVAILABLE", value: 750_000 },
    };
    renderPage();
    const money = screen.getByTestId("load-money");
    expect(money).toHaveTextContent("1.250.000");
    expect(money).toHaveTextContent("750.000");
    expect(money).toHaveTextContent("—");
  });

  it("opens the financial details from the button and closes back to the page", async () => {
    renderPage();
    fireEvent.click(screen.getByTestId("load-open-finance"));
    expect(await screen.findByTestId("mock-financial-panel")).toHaveTextContent("load-101");
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /close/i }));
    await waitFor(() => expect(screen.queryByTestId("mock-financial-panel")).not.toBeInTheDocument());
  });

  it("the invoice step of a delivered order opens the financial details", async () => {
    state.query.data = { data: { ...load, status: "DELIVERED", deliveredAt: "2026-12-20T02:00:00Z" } };
    renderPage();
    fireEvent.click(screen.getByTestId("load-next-step"));
    expect(await screen.findByTestId("mock-financial-panel")).toBeInTheDocument();
  });

  it("sends old ?tab=ai links to the dispatch screen with this order selected", () => {
    render(
      <MemoryRouter initialEntries={["/loads/show/load-101?tab=ai"]}>
        <App>
          <Routes>
            <Route element={<LoadShow />} path="/loads/show/:id" />
            <Route element={<Address />} path="/tms/dispatch" />
          </Routes>
        </App>
      </MemoryRouter>,
    );
    expect(screen.getByTestId("address")).toHaveTextContent("/tms/dispatch?shipment=load-101");
  });

  it("links to the truck suggestions only with permission to view them", () => {
    state.query.data = { data: { ...load, status: "OPEN", assignedTruckId: null } };
    const { unmount } = renderPage();
    expect(screen.getByRole("link", { name: /Xem đề xuất của AI/ })).toHaveAttribute("href", "/tms/dispatch?shipment=load-101");
    unmount();
    state.denied.add("ai-dispatch:AI_DISPATCH_VIEW");
    renderPage();
    expect(screen.queryByRole("link", { name: /Xem đề xuất của AI/ })).not.toBeInTheDocument();
  });

  it("old ?tab= links scroll to the matching card", () => {
    const scrolled: string[] = [];
    Element.prototype.scrollIntoView = function scrollIntoView() { scrolled.push(this.id); };
    renderPage("/loads/show/load-101?tab=timeline").unmount();
    renderPage("/loads/show/load-101?tab=dispatch");
    expect(scrolled).toEqual(["load-events", "load-related"]);
  });
});
