import { Refine, type DataProvider } from "@refinedev/core";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App as AntdApp } from "antd";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DispatchLayout } from "@/pages/tms-flow/DispatchLayout";
import { DispatchPage } from "@/pages/tms-flow/DispatchPage";
import { LiveTrackingPage } from "@/pages/tms-flow/LiveTrackingPage";
import { setScreenWidth } from "@/tests/fixtures/screenWidth";

type Row = Record<string, unknown>;

/** Backend giả ở tầng HTTP: mỗi đường dẫn một câu trả lời, hoặc một lỗi để ném ra. */
const backend = vi.hoisted(() => ({
  replies: {} as Record<string, unknown>,
  sent: [] as { body: unknown; params: unknown; url: string }[],
}));

vi.mock("@/lib/apiClient", async () => {
  const { AxiosError } = await import("axios");
  const { ApiHttpError } = await import("@/lib/httpError");
  /** `raw` trả nguyên phong bì `{ data }`, còn lại bộ gọi API đã bóc sẵn. */
  const answer = async (url: string, body: unknown, config: { logistics?: { responseMode?: string }; params?: unknown } = {}) => {
    const { params } = config;
    backend.sent.push({ url, body, params });
    const reply = backend.replies[url];
    const data = typeof reply === "function" ? reply({ body, params }) : reply;
    const { code = "INTERNAL_ERROR", fail, message = "" } = (data ?? {}) as { code?: string; fail?: number; message?: string };
    if (fail) {
      const response = { status: fail, data, statusText: "", headers: {}, config: {} };
      const cause = new AxiosError("request failed", undefined, undefined, undefined, response as never);
      throw new ApiHttpError({ cause, code, message, requestId: null, statusCode: fail });
    }
    const payload = data ?? { items: [], totalItems: 0 };
    return { data: config.logistics?.responseMode === "raw" ? { data: payload } : payload };
  };
  return {
    getLogisticsApiClient: () => ({
      instance: {
        get: (url: string, config?: object) => answer(url, undefined, config),
        post: (url: string, body: unknown, config?: object) => answer(url, body, config),
      },
    }),
  };
});
vi.mock("@/hooks/auth/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "tenant-1" } }) }));
vi.mock("@/hooks/tms-flow/useShipmentRoute", () => ({ useShipmentRoute: () => backend.replies.road }));
vi.mock("@/components/map/MapShell", () => import("@/tests/fixtures/mapMocks"));
vi.mock("@/components/map/MapMarker", () => import("@/tests/fixtures/mapMocks"));
vi.mock("@/components/map/MapView", () => import("@/tests/fixtures/mapMocks"));
vi.mock("@/components/map/FleetRouteLayer", () => import("@/tests/fixtures/mapMocks"));
vi.mock("@/components/map/TerminalLayer", () => import("@/tests/fixtures/mapMocks"));
vi.mock("@/components/loads/LoadQuickView", () => ({
  LoadQuickView: ({ id }: { id?: string }) => (id ? <div data-testid="quick-view">{id}</div> : null),
}));

const order = (number: number, extra: Row = {}): Row => ({
  id: `l${number}`, number, name: `Đơn ${number}`, customerName: "Minh Phát", status: "OPEN", isHazmat: false, weightLbs: 8818.49, volumeCuft: 423.78,
  originAddressCity: "Dĩ An", destinationAddressCity: "Cái Răng", originLocationLatitude: 10.9, originLocationLongitude: 106.77,
  destinationLocationLatitude: 10, destinationLocationLongitude: 105.75, ...extra,
});
const suggestion = (extra: Row = {}): Row => ({
  decisionId: "d1", loadId: "l1024", rank: 1, truckId: "t1", truckNumber: "51C-482.16", driverId: "e1", driverName: "Nguyễn Văn An",
  score: 74.7, confidence: "HIGH", status: "Suggested", reasoning: "Xe gần điểm lấy nhất.", metrics: { deadheadMiles: 7.5, hosRemainingHours: 8.4 }, ...extra,
});
const second = suggestion({ decisionId: "d2", rank: 2, truckId: "t2", truckNumber: "51D-064.92", driverId: "e2", driverName: "Đỗ Mạnh Hùng", score: 66.1 });
const truck = (id: string, extra: Row = {}): Row => ({
  id, number: id, status: "AVAILABLE", type: "BOX_TRUCK", vehicleCapacity: 8000, currentLocationLatitude: 10.8, currentLocationLongitude: 106.7, ...extra,
});
const valid = { hasActiveRecord: true, expiryStatus: "VALID" };
const summary = { license: valid, healthCheck: valid, upcomingExpirations: [] };
const page = (items: Row[], extra: Row = {}) => ({ items, totalItems: items.length, totalPages: 1, currentPage: 1, pageSize: 20, ...extra });
const overview = (loadId: string, extra: Row = {}) => ({ loadId, blockingGapsCount: 0, dispatchStatus: "UNASSIGNED", latestSessionId: null, ...extra });

const QUEUE = "/api/loads/dispatch-board/unassigned";
const RISK = "/api/loads/dispatch-board/risk";
const PENDING = "/api/ai/dispatch/pending";
const RUNS = "/api/ai/dispatch/runs";
const APPROVE = "/api/ai/dispatch/decisions/d1/approve";
const REJECT = "/api/ai/dispatch/decisions/d1/reject";

let denied = new Set<string>();
let trucks: Record<string, Row> = {};

const Address = () => {
  const { pathname, search } = useLocation();
  return <output data-testid="address">{pathname + search}</output>;
};

const renderPage = (address = "/tms/dispatch") => {
  const dataProvider = {
    getApiUrl: () => "",
    getList: async () => ({ data: [], total: 3 }),
    getMany: async ({ ids, resource }: { ids: string[]; resource: string }) =>
      ({ data: ids.map((id) => (resource === "trucks" ? trucks[id] : order(1021, { id }))).filter(Boolean) }),
  } as unknown as DataProvider;
  return render(
    <MemoryRouter initialEntries={[address]}>
      <Refine
        accessControlProvider={{ can: async ({ action, resource }) => ({ can: !denied.has(`${resource}:${action}`) }) }}
        dataProvider={dataProvider}
        options={{ disableTelemetry: true, reactQuery: { clientConfig: { defaultOptions: { queries: { retry: false } } } } }}
      >
        <AntdApp>
          <Address />
          <Routes>
            <Route element={<DispatchLayout />}>
              <Route element={<DispatchPage />} path="/tms/dispatch" />
              <Route element={<LiveTrackingPage />} path="/tms/live-tracking" />
            </Route>
            <Route element={null} path="*" />
          </Routes>
        </AntdApp>
      </Refine>
    </MemoryRouter>,
  );
};

const sentTo = (url: string) => backend.sent.filter((request) => request.url === url);
const pickedOrder = () => within(screen.getByTestId("dispatch-orders")).queryByRole("radio", { checked: true, name: /\d{4}/u });

beforeEach(() => {
  denied = new Set();
  setScreenWidth(1440);
  trucks = { t1: truck("t1"), t2: truck("t2") };
  backend.sent = [];
  backend.replies = {
    [QUEUE]: page([order(1025), order(1024)]),
    [PENDING]: [suggestion(), second],
    "/api/ai/loads/overview": [overview("l1025"), overview("l1024", { latestSessionId: "s1" })],
    road: { isError: false, isFallbackStraightLine: false, isLoading: false, routeCoordinates: [[106.77, 10.9], [106.2, 10.4], [105.75, 10]] },
    "/api/ai/features": { enabled: true, dispatchOptimization: true, dryRun: false },
    "/api/ai/gaps": { gaps: [] },
    "/api/ai/dispatch/sessions/s1": { id: "s1", number: 118, startedAt: "2026-12-27T03:00:00Z", decisions: [suggestion(), second] },
    "/api/drivers/e1/profile-summary": summary,
    "/api/drivers/e2/profile-summary": summary,
  };
});

afterEach(() => vi.unstubAllGlobals());

describe("Điều phối: chọn đơn", () => {
  it("chọn sẵn đơn đang có đề xuất, kèm xe hạng 1, và dẫn sang các màn liên quan", async () => {
    renderPage();
    expect(await screen.findByTestId("suggestion-approve")).toBeInTheDocument();
    expect(pickedOrder()).toHaveAccessibleName(/1024/u);
    expect(screen.getByTestId("dispatch-trucks")).toHaveTextContent("51C-482.16");
    expect(screen.getByTestId("dispatch-trucks")).toHaveTextContent("Rỗng 12 km, còn 8,4 giờ lái");
    const map = within(screen.getByTestId("dispatch-map"));
    expect(await map.findByRole("button", { name: /51C-482\.16/u, pressed: true })).toBeInTheDocument();
    await waitFor(() => expect(map.getByTestId("route-count")).toHaveTextContent("1"));
    expect(screen.getByRole("link", { name: /Tạo đơn hàng/u })).toHaveAttribute("href", "/loads/create");
    fireEvent.click(await screen.findByRole("tab", { name: "Theo dõi 3" }));
    expect(screen.getByTestId("address")).toHaveTextContent("/tms/live-tracking");
  });

  it("danh sách lỗi thì nói rõ, không ghi 0 đơn, và thử lại được", async () => {
    backend.replies[QUEUE] = { fail: 500, code: "INTERNAL_ERROR" };
    renderPage();
    const card = screen.getByTestId("dispatch-orders");
    expect(await within(card).findByText("Chưa tải được danh sách đơn chờ xe.")).toBeInTheDocument();
    expect(card).not.toHaveTextContent("0 đơn");
    backend.replies[QUEUE] = page([order(1024)]);
    fireEvent.click(within(card).getByRole("button", { name: "Thử lại" }));
    expect(await within(card).findByText("1024, Minh Phát")).toBeInTheDocument();
  });

  it("không còn đơn chờ xe thì nói đúng như vậy", async () => {
    backend.replies[QUEUE] = page([]);
    renderPage();
    expect(await screen.findByText("Không còn đơn nào chờ xe")).toBeInTheDocument();
    expect(screen.getByTestId("dispatch-run")).toBeDisabled();
  });

  it("tải thêm trang sau và đếm theo tổng của backend", async () => {
    backend.replies[QUEUE] = ({ params }: { params: { page: number } }) =>
      params.page === 1
        ? page(Array.from({ length: 20 }, (_, index) => order(1100 + index)), { totalItems: 21, totalPages: 2 })
        : page([order(1024)], { totalItems: 21, totalPages: 2, currentPage: 2 });
    renderPage();
    const card = screen.getByTestId("dispatch-orders");
    expect(await within(card).findByText("21 đơn")).toBeInTheDocument();
    fireEvent.click(within(card).getByRole("button", { name: "Xem thêm đơn" }));
    expect(await within(card).findByText("1024, Minh Phát")).toBeInTheDocument();
    expect(within(card).queryByRole("button", { name: "Xem thêm đơn" })).not.toBeInTheDocument();
  });

  it("chọn đơn khác thì ghi vào địa chỉ để tải lại trang vẫn đúng đơn", async () => {
    renderPage("/tms/dispatch?decision=d1&filter=at-risk");
    await screen.findByTestId("suggestion-approve");
    fireEvent.click(screen.getByRole("radio", { name: /1025/u }));
    expect(screen.getByTestId("address")).toHaveTextContent("/tms/dispatch?shipment=l1025");
    expect(await screen.findByText("Đơn này chưa có đề xuất xe")).toBeInTheDocument();
  });

  it.each([
    ["số đơn trong thông báo", "?q=1025", /1025/u],
    ["đề xuất trong thông báo", "?decision=d2", /1024/u],
    ["đơn trong link", "?shipment=l1025", /1025/u],
  ])("mở theo %s", async (_, search, name) => {
    renderPage(`/tms/dispatch${search}`);
    await waitFor(() => expect(pickedOrder()).toHaveAccessibleName(name));
  });

  it("đơn trong link nằm ngoài trang đã tải thì vẫn đọc và chọn được", async () => {
    backend.replies["/api/loads/l900"] = order(900);
    renderPage("/tms/dispatch?shipment=l900");
    expect(await screen.findByRole("radio", { name: /900/u, checked: true })).toBeInTheDocument();
  });

  it("đơn trong link đã có xe thì nói rõ và không tự nhảy sang đơn khác", async () => {
    backend.replies["/api/loads/l900"] = order(900, { assignedTruckId: "t9" });
    renderPage("/tms/dispatch?shipment=l900");
    const notice = await screen.findByTestId("dispatch-not-waiting");
    expect(notice).toHaveTextContent("Đơn 900 đã có xe");
    expect(within(notice).getByRole("link")).toHaveAttribute("href", "/loads/show/l900");
    expect(pickedOrder()).toBeNull();
    expect(screen.queryByTestId("suggestion-approve")).not.toBeInTheDocument();
  });

  it("số đơn không còn chờ xe được dò trong danh sách rủi ro để mở đúng đơn", async () => {
    backend.replies[RISK] = page([{ load: order(1021, { assignedTruckId: "t9" }), riskReasons: [] } as Row]);
    renderPage("/tms/dispatch?q=1021");
    expect(await screen.findByRole("link", { name: "Mở đơn" })).toHaveAttribute("href", "/loads/show/l1021");
  });

  it.each([403, 404])("đơn trong link trả %s thì dẫn về danh sách đơn", async (status) => {
    backend.replies["/api/loads/l900"] = { fail: status, code: "X" };
    renderPage("/tms/dispatch?shipment=l900");
    const notice = await screen.findByTestId("dispatch-not-waiting");
    expect(notice).toHaveTextContent("Không đọc được đơn trong link này");
    expect(within(notice).getByRole("link")).toHaveAttribute("href", "/loads");
  });

  it("đơn thiếu trọng lượng hoặc thiếu thông tin bắt buộc thì khóa, bấm Bổ sung để điền", async () => {
    backend.replies[QUEUE] = page([order(1026, { weightLbs: null }), order(1027), order(1024)]);
    backend.replies["/api/ai/loads/overview"] = [overview("l1027", { blockingGapsCount: 2 })];
    renderPage();
    expect(await screen.findByRole("radio", { name: /1026/u })).toBeDisabled();
    await waitFor(() => expect(screen.getByRole("radio", { name: /1027/u })).toBeDisabled());
    expect(screen.getByText("Thiếu trọng lượng, chưa xếp xe được")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Bổ sung" })[0]);
    expect(screen.getByTestId("quick-view")).toHaveTextContent("l1026");
  });
});

describe("Điều phối: bản đồ và hai cột", () => {
  it("chuyển tab thì giữ nguyên khung bản đồ", async () => {
    renderPage();
    const map = await screen.findByTestId("dispatch-map");
    fireEvent.click(await screen.findByRole("tab", { name: /Theo dõi/u }));
    expect(await screen.findByTestId("live-tracking-map")).toBe(map);
    fireEvent.click(screen.getByRole("tab", { name: /Chờ duyệt/u }));
    expect(await screen.findByTestId("dispatch-map")).toBe(map);
  });

  it("đáy bản đồ nêu giờ hẹn của đơn; chưa lấy được đường bộ thì nói rõ là nối thẳng", async () => {
    backend.replies.road = { isError: true, isFallbackStraightLine: false, isLoading: false, routeCoordinates: [] };
    backend.replies[QUEUE] = page([order(1024, { requestedDeliveryDate: new Date(2027, 0, 5, 16).toISOString() })]);
    renderPage();
    const progress = await screen.findByRole("region", { name: "Đơn 1024" });
    expect(progress).toHaveTextContent("Dĩ An đến Cái Răng");
    expect(progress).toHaveTextContent("Hẹn 05/01 16:00");
    expect(progress).toHaveTextContent("bản đồ nối thẳng hai điểm");
  });

  it("đơn thiếu tọa độ thì nói rõ vì sao chưa có tuyến", async () => {
    backend.replies[QUEUE] = page([order(1024, { destinationLocationLatitude: null })]);
    renderPage();
    expect(await screen.findByText(/chưa có đủ tọa độ/u)).toBeInTheDocument();
    expect(screen.getByTestId("route-count")).toHaveTextContent("0");
  });

  it("màn 1280 mở cột đơn trước; bấm một đơn hoặc nhấn Enter thì sang cột xe", async () => {
    setScreenWidth(1280);
    renderPage();
    const orders = screen.getByRole("region", { name: "Đơn chờ xếp xe" });
    const picked = await within(orders).findByRole("radio", { name: /1024/u });
    expect(within(orders).getByRole("button", { name: "Thu cột Đơn chờ xếp xe" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mở cột Xe phù hợp" })).toBeInTheDocument();

    fireEvent.keyDown(picked, { key: "Enter" });
    expect(await screen.findByRole("button", { name: "Thu cột Xe phù hợp" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mở cột Đơn chờ xếp xe" }));
    expect(within(orders).getByRole("button", { name: "Thu cột Đơn chờ xếp xe" })).toBeInTheDocument();
    expect(orders).toHaveFocus();
  });

  it("link chỉ đích danh một đơn thì màn 1280 mở luôn cột xe", async () => {
    setScreenWidth(1280);
    renderPage("/tms/dispatch?shipment=l1024");
    expect(await screen.findByTestId("suggestion-approve")).toBeVisible();
    expect(screen.getByRole("button", { name: "Mở cột Đơn chờ xếp xe" })).toBeInTheDocument();
  });
});

describe("Điều phối: chờ duyệt", () => {
  it("chỉ liệt kê đơn đang có đề xuất, đếm theo đơn, kể cả đơn chưa nằm trong trang đã tải", async () => {
    backend.replies[PENDING] = [suggestion(), second, suggestion({ decisionId: "d3", loadId: "l1021" })];
    renderPage("/tms/dispatch?view=pending");
    const orders = screen.getByTestId("dispatch-orders");
    expect(await within(orders).findByText("2 đơn")).toBeInTheDocument();
    expect(within(orders).getByRole("radio", { name: /1024/u })).toBeChecked();
    expect(within(orders).getByRole("radio", { name: /1021/u })).toBeInTheDocument();
    expect(within(orders).queryByRole("radio", { name: /1025/u })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Chờ duyệt 2", selected: true })).toBeInTheDocument();
  });

  it("duyệt bằng các nút như Hàng chờ; từ chối xong thì sang đơn kế tiếp", async () => {
    backend.replies[PENDING] = [suggestion(), suggestion({ decisionId: "d3", loadId: "l1025" })];
    backend.replies[REJECT] = () => {
      backend.replies[PENDING] = [suggestion({ decisionId: "d3", loadId: "l1025" })];
      return suggestion({ status: "Rejected" });
    };
    renderPage("/tms/dispatch?view=pending");
    await waitFor(() => expect(pickedOrder()).toHaveAccessibleName(/1024/u));
    fireEvent.click(await screen.findByTestId("suggestion-reject"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("radio", { name: "Muốn tài xế quen tuyến hơn" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Lưu lý do" }));
    await waitFor(() => expect(pickedOrder()).toHaveAccessibleName(/1025/u));
  });

  it("không có đề xuất thì nói rõ và vẫn mở được đề xuất trước đây", async () => {
    backend.replies[PENDING] = [];
    backend.replies["/api/ai/dispatch/sessions"] = { items: [{ id: "s1", number: 118 }], totalItems: 1 };
    renderPage("/tms/dispatch?view=pending");
    expect(await screen.findByText("Không có đề xuất nào chờ duyệt")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "Đề xuất trước đây" }));
    expect(await screen.findByTestId("dispatch-history")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Chờ duyệt/u, selected: true })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Về Chờ duyệt" })).toHaveAttribute("href", "/tms/dispatch?view=pending");
  });

  it("chưa tải được đề xuất thì báo lỗi, không nói là hết việc", async () => {
    backend.replies[PENDING] = { fail: 500 };
    renderPage("/tms/dispatch?view=pending");
    const orders = screen.getByTestId("dispatch-orders");
    expect(await within(orders).findByText("Chưa tải được các đề xuất chờ duyệt.")).toBeInTheDocument();
    expect(orders).not.toHaveTextContent("Không có đề xuất nào chờ duyệt");
  });
});

describe("Điều phối: xếp xe", () => {
  it("gửi lời dặn cho đúng một đơn rồi hiện xe vừa được đề xuất", async () => {
    backend.replies[PENDING] = [];
    backend.replies["/api/ai/loads/overview"] = [overview("l1024")];
    backend.replies[RUNS] = () => {
      backend.replies[PENDING] = [suggestion()];
      return { suggestions: [suggestion()] };
    };
    renderPage("/tms/dispatch?shipment=l1024");
    expect(await screen.findByText("Đơn này chưa có đề xuất xe")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Dặn thêm cho AI/u), { target: { value: "  Ưu tiên tài xế quen đường  " } });
    fireEvent.click(screen.getByTestId("dispatch-run"));
    expect(await screen.findByTestId("suggestion-approve")).toBeInTheDocument();
    expect(sentTo(RUNS)[0].body).toMatchObject({ loadId: "l1024", instructions: "Ưu tiên tài xế quen đường" });
  });

  it("không tìm được xe thì liệt kê từng xe vướng gì và cách gỡ", async () => {
    backend.replies[PENDING] = [];
    backend.replies["/api/ai/loads/overview"] = [overview("l1024", { latestRunAt: "2026-12-27T03:00:00Z" })];
    backend.replies["/api/ai/gaps"] = {
      gaps: [{ id: "g", loadId: "l1024", ruleCode: "DISPATCH_EVIDENCE_MISSING", severity: "WARNING", status: "OPEN", questionTemplate: "Xe 60C-305.77 chưa có tọa độ vị trí hiện tại." }],
    };
    renderPage("/tms/dispatch?shipment=l1024");
    expect(await within(screen.getByTestId("dispatch-trucks")).findByText("Không xe nào phù hợp lúc này")).toBeInTheDocument();
    expect(await screen.findByText("60C-305.77")).toBeInTheDocument();
    expect(screen.getByText("Cập nhật vị trí xe")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Gắn vào chuyến bằng tay" })).toHaveAttribute("href", "/loads/show/l1024?tab=dispatch");
  });

  it("backend từ chối xếp xe thì hiện đúng lý do", async () => {
    backend.replies[RUNS] = { fail: 422, code: "BLOCKED_BY_GAP", message: "Đơn còn thiếu ngày giao" };
    renderPage();
    await screen.findByTestId("suggestion-approve");
    fireEvent.click(screen.getByTestId("dispatch-run"));
    expect(await screen.findByText(/Đơn còn thiếu ngày giao/u)).toBeInTheDocument();
  });

  it("AI đang tắt thì khóa nút xếp và chỉ đường gắn bằng tay", async () => {
    backend.replies[PENDING] = [];
    backend.replies["/api/ai/features"] = { enabled: false };
    renderPage("/tms/dispatch?shipment=l1024");
    expect(await screen.findByRole("link", { name: "Gắn vào chuyến bằng tay" })).toBeInTheDocument();
    expect(screen.getByTestId("dispatch-run")).toBeDisabled();
  });

  it("chế độ thử thì báo cho người dùng biết", async () => {
    backend.replies["/api/ai/features"] = { enabled: true, dryRun: true };
    renderPage();
    expect(await screen.findByText(/Chế độ thử/u)).toBeInTheDocument();
  });
});

describe("Điều phối: duyệt và từ chối", () => {
  it("duyệt xong mở chuyến mà đơn vừa vào", async () => {
    backend.replies[APPROVE] = suggestion({ status: "Executed", tripId: "p312" });
    renderPage();
    fireEvent.click(await screen.findByTestId("suggestion-approve"));
    await waitFor(() => expect(screen.getByTestId("address")).toHaveTextContent("/trips/show/p312"));
    expect(sentTo(APPROVE)).toHaveLength(1);
  });

  it("đề xuất đã đổi trên máy chủ thì không gửi lệnh duyệt", async () => {
    renderPage();
    const approve = await screen.findByTestId("suggestion-approve");
    backend.replies[PENDING] = [suggestion({ score: 50 })];
    fireEvent.click(approve);
    expect(await screen.findByTestId("dispatch-approve-error")).toBeInTheDocument();
    expect(sentTo(APPROVE)).toHaveLength(0);
    expect(screen.getByTestId("address")).toHaveTextContent("/tms/dispatch");
  });

  it("backend kiểm tra lại và từ chối thì nói lý do, bỏ câu mở đầu kỹ thuật", async () => {
    backend.replies[APPROVE] = { fail: 409, code: "FEASIBILITY_FAILED", message: "Revalidation thất bại: Xe đang chạy một chuyến khác." };
    renderPage();
    fireEvent.click(await screen.findByTestId("suggestion-approve"));
    const alert = await screen.findByTestId("dispatch-approve-error");
    expect(alert).toHaveTextContent("Chưa xếp được vào chuyến: Xe đang chạy một chuyến khác.");
    expect(alert).not.toHaveTextContent("Revalidation");
  });

  it("có cảnh báo thì phải đọc trước, đổi xe là phải đọc lại", async () => {
    const expiring = { ...summary, license: { hasActiveRecord: true, expiryStatus: "EXPIRED" } };
    backend.replies["/api/drivers/e1/profile-summary"] = expiring;
    backend.replies["/api/drivers/e2/profile-summary"] = expiring;
    renderPage();
    const read = await screen.findByRole("checkbox", { name: "Tôi đã đọc 1 cảnh báo" });
    expect(screen.getByTestId("suggestion-approve")).toBeDisabled();
    fireEvent.click(read);
    expect(screen.getByTestId("suggestion-approve")).toBeEnabled();
    fireEvent.click(screen.getByRole("radio", { name: /51D-064\.92/u }));
    expect(await screen.findByRole("checkbox", { name: "Tôi đã đọc 1 cảnh báo" })).not.toBeChecked();
    expect(screen.getByTestId("suggestion-approve")).toBeDisabled();
  });

  it("xe hạng 1 quá tải thì chọn sẵn xe hạng 2; chọn lại xe quá tải thì không duyệt được", async () => {
    trucks.t1 = truck("t1", { vehicleCapacity: 3500 });
    renderPage();
    await waitFor(() => expect(screen.getByRole("radio", { name: /51D-064\.92/u })).toBeChecked());
    fireEvent.click(screen.getByRole("radio", { name: /51C-482\.16/u }));
    expect(screen.getByTestId("suggestion-approve")).toBeDisabled();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("đề xuất thiếu tên tài xế thì không duyệt, không từ chối được", async () => {
    backend.replies[PENDING] = [suggestion({ driverName: null })];
    renderPage();
    expect(await screen.findByTestId("suggestion-approve")).toBeDisabled();
    expect(screen.getByTestId("suggestion-reject")).toBeDisabled();
    expect(screen.getByText(/thiếu tên xe hoặc tên tài xế/u)).toBeInTheDocument();
  });

  it("đề xuất không có điểm và số đo thì bỏ trống, không ghi số 0", async () => {
    backend.replies[PENDING] = [suggestion({ score: null, metrics: null })];
    renderPage();
    await screen.findByTestId("suggestion-approve");
    const card = screen.getByTestId("dispatch-trucks");
    expect(card).not.toHaveTextContent("điểm");
    expect(card).not.toHaveTextContent("Rỗng");
  });

  it("từ chối phải chọn lý do, lý do khác phải ghi rõ", async () => {
    backend.replies[REJECT] = suggestion({ status: "Rejected" });
    renderPage();
    fireEvent.click(await screen.findByTestId("suggestion-reject"));
    const dialog = await screen.findByRole("dialog");
    const save = within(dialog).getByRole("button", { name: "Lưu lý do" });
    expect(save).toBeDisabled();
    fireEvent.click(within(dialog).getByRole("radio", { name: "Lý do khác" }));
    fireEvent.click(save);
    expect(await within(dialog).findByText("Ghi rõ lý do.")).toBeInTheDocument();
    expect(sentTo(REJECT)).toHaveLength(0);
    fireEvent.click(within(dialog).getByRole("radio", { name: "Muốn tài xế quen tuyến hơn" }));
    fireEvent.change(within(dialog).getByLabelText("Ghi thêm"), { target: { value: "Đường hẹp" } });
    fireEvent.click(save);
    await waitFor(() => expect(sentTo(REJECT)[0]?.body).toEqual({ reason: "Muốn tài xế quen tuyến hơn. Đường hẹp" }));
  });

  it("chỉ được xem thì không có nút duyệt và từ chối", async () => {
    denied = new Set(["ai-dispatch:AI_DISPATCH_APPROVE", "ai-dispatch:AI_DISPATCH_RUN"]);
    renderPage();
    expect(await screen.findByRole("radio", { name: /51C-482\.16/u })).toBeInTheDocument();
    expect(screen.queryByTestId("suggestion-approve")).not.toBeInTheDocument();
    expect(screen.getByTestId("dispatch-run")).toBeDisabled();
  });

  it("không có quyền xem đề xuất thì vẫn thấy đơn chờ, không gọi API đề xuất", async () => {
    denied = new Set(["ai-dispatch:AI_DISPATCH_VIEW", "ai-dispatch:AI_DISPATCH_APPROVE", "ai-dispatch:AI_DISPATCH_RUN"]);
    renderPage();
    expect(await screen.findByRole("radio", { name: /1024/u })).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Chờ duyệt/u })).not.toBeInTheDocument();
    expect(sentTo(PENDING)).toHaveLength(0);
  });
});

describe("Điều phối: đề xuất trước đây", () => {
  const sessions = (items: Row[]) => ({ items, totalItems: items.length });

  it("mỗi dòng là một lần xếp, mở ra xem được vì sao không duyệt", async () => {
    backend.replies["/api/ai/dispatch/sessions"] = sessions([{ id: "s1", number: 118 }, { id: "s2", number: 112 }]);
    backend.replies["/api/ai/dispatch/sessions/s1"] = { id: "s1", number: 118, decisions: [suggestion({ status: "Failed" })] };
    backend.replies["/api/ai/dispatch/sessions/s2"] = { id: "s2", number: 112, decisions: [] };
    renderPage("/tms/dispatch?tab=history");
    const table = await screen.findByTestId("dispatch-history");
    expect(await within(table).findByText("51C-482.16")).toBeInTheDocument();
    expect(await within(table).findByText("Chưa có xe")).toBeInTheDocument();
    fireEvent.click(within(table).getByRole("button", { name: "Số 118" }));
    expect(await screen.findByText("Vì sao không duyệt được")).toBeInTheDocument();
  });

  it("một dòng lỗi không làm hỏng cả bảng", async () => {
    backend.replies["/api/ai/dispatch/sessions"] = sessions([{ id: "s1", number: 118 }, { id: "s2", number: 112 }]);
    backend.replies["/api/ai/dispatch/sessions/s2"] = { fail: 500 };
    renderPage("/tms/dispatch?tab=history");
    expect(await screen.findByText("51C-482.16")).toBeInTheDocument();
    expect((await screen.findAllByText("Chưa tải được")).length).toBeGreaterThan(0);
  });

  it("cả danh sách lỗi thì báo lỗi và thử lại được", async () => {
    backend.replies["/api/ai/dispatch/sessions"] = { fail: 500 };
    renderPage("/tms/dispatch?tab=history");
    const retry = await screen.findByRole("button", { name: /Thử lại|Tải lại/u });
    backend.replies["/api/ai/dispatch/sessions"] = sessions([{ id: "s1", number: 118 }]);
    fireEvent.click(retry);
    expect(await screen.findByRole("button", { name: "Số 118" })).toBeInTheDocument();
  });
});
