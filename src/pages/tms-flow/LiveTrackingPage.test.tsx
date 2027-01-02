import { Refine, type DataProvider } from "@refinedev/core";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App as AntdApp } from "antd";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DispatchLayout } from "@/pages/tms-flow/DispatchLayout";
import { LiveTrackingPage } from "@/pages/tms-flow/LiveTrackingPage";
import { setScreenWidth } from "@/tests/fixtures/screenWidth";

type Row = Record<string, unknown>;

const backend = vi.hoisted(() => ({ broken: new Set<string>(), replies: {} as Record<string, unknown> }));

vi.mock("@/lib/apiClient", () => ({
  getLogisticsApiClient: () => ({
    instance: {
      get: async (url: string) => {
        if (backend.broken.has(url)) throw new Error(`${url} is down`);
        return { data: backend.replies[url] ?? { items: [], totalItems: 0 } };
      },
    },
  }),
}));
vi.mock("@/hooks/auth/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "tenant-1" } }) }));
vi.mock("@/api/routing/routing.api", () => ({ fetchRouteEstimate: async () => backend.replies.road ?? null }));
vi.mock("@/components/map/MapShell", () => import("@/tests/fixtures/mapMocks"));
vi.mock("@/components/map/MapMarker", () => import("@/tests/fixtures/mapMocks"));
vi.mock("@/components/map/MapView", () => import("@/tests/fixtures/mapMocks"));
vi.mock("@/components/map/FleetRouteLayer", () => import("@/tests/fixtures/mapMocks"));
vi.mock("@/components/map/TerminalLayer", () => import("@/tests/fixtures/mapMocks"));

const inHours = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
const truck = (id: string, plate: string, extra: Row = {}): Row => ({
  id, number: plate, licensePlate: plate, status: "AVAILABLE", type: "BOX_TRUCK", vehicleCapacity: 8000, mainDriverId: `d-${id}`,
  mainDriverName: "Nguyễn Văn An", currentLocationLatitude: 10.5, currentLocationLongitude: 106.5, ...extra,
});
const stops = [
  { id: "s1", order: 1, type: "PICKUP", status: "DEPARTED", loadId: "l1", addressCity: "Biên Hòa", latitude: 10.9, longitude: 106.9, arrivedAt: inHours(-3), departedAt: inHours(-2) },
  { id: "s2", order: 2, type: "DELIVERY", status: "PENDING", loadId: "l1", addressCity: "Mỹ Tho", latitude: 10.3, longitude: 106.3, appointmentEnd: inHours(1) },
];

let denied = new Set<string>();
let trips: Record<string, Row[]> = {};
let brokenTrips = false;

const Address = () => {
  const { pathname, search } = useLocation();
  return <output data-testid="address">{pathname + search}</output>;
};

const renderPage = (search = "") => {
  const dataProvider = {
    custom: async () => ({ data: [] }),
    getApiUrl: () => "",
    getList: async ({ filters = [], resource }: { filters?: { field: string; value: string }[]; resource: string }) => {
      if (resource === "trips" && brokenTrips) throw { message: "down", statusCode: 500 };
      const data = resource === "trips" ? trips[filters.find(({ field }) => field === "status")?.value ?? ""] ?? [] : [];
      return { data, total: data.length };
    },
    getMany: async ({ ids }: { ids: string[] }) => ({ data: ids.map((id) => ({ id, number: 1021, weightLbs: 5732.02 })) }),
    getOne: async ({ id }: { id: string }) => ({ data: { id, phoneNumber: "0903 112 233" } }),
  } as unknown as DataProvider;
  return render(
    <MemoryRouter initialEntries={[`/tms/live-tracking${search}`]}>
      <Refine
        accessControlProvider={{ can: async ({ action, resource }) => ({ can: !denied.has(`${resource}:${action}`) }) }}
        dataProvider={dataProvider}
        options={{ disableTelemetry: true, reactQuery: { clientConfig: { defaultOptions: { queries: { retry: false } } } } }}
      >
        <AntdApp>
          <Address />
          <Routes>
            <Route element={<DispatchLayout />}>
              <Route element={<LiveTrackingPage />} path="/tms/live-tracking" />
            </Route>
            <Route element={null} path="*" />
          </Routes>
        </AntdApp>
      </Refine>
    </MemoryRouter>,
  );
};

const list = () => screen.findByRole("list", { name: "Danh sách xe" });
const rows = async () => within(await list()).getAllByRole("button");
const row = async (plate: string) => within(await list()).findByRole("button", { name: new RegExp(plate) });

describe("LiveTrackingPage", () => {
  beforeEach(() => {
    denied = new Set();
    brokenTrips = false;
    setScreenWidth(1440);
    trips = { IN_PROGRESS: [{ id: "t310", number: 310, name: "Tuyến Mỹ Tho", status: "IN_PROGRESS", truckId: "1" }] };
    backend.broken = new Set();
    backend.replies = {
      "/api/trucks": {
        items: [
          truck("3", "51C-290.45", { status: "OUT_OF_SERVICE", vehicleCapacity: null }),
          truck("2", "51C-482.16", { currentLocationLatitude: null }),
          truck("1", "51D-117.03", { mainDriverName: "Trần Quốc Bảo", status: "IN_USE", vehicleCapacity: 5000 }),
        ],
        totalItems: 3, totalPages: 1, currentPage: 1, pageSize: 100,
      },
      "/api/trips/t310/stops": stops,
      "/api/trips/t310/eta": { stops: [{ stopId: "s2", eta: inHours(1.6), lateMinutes: 35 }] },
      road: { coordinates: [[106.9, 10.9], [106.5, 10.5], [106.3, 10.3]], distanceMiles: 62.14, durationMinutes: 120 },
    };
  });

  afterEach(() => vi.unstubAllGlobals());

  it("xe trễ đứng đầu, kèm chuyến và số km còn lại; xe chưa có vị trí được ghi rõ", async () => {
    renderPage();

    const late = await row("51D-117.03");
    await waitFor(() => expect(late).toHaveTextContent("Trễ 35 phút"));
    expect(late).toHaveTextContent("Trần Quốc Bảo, 5 tấn");
    expect(late).toHaveTextContent("Chuyến 310, Biên Hòa đến Mỹ Tho");
    await waitFor(() => expect(late).toHaveTextContent(/Còn 3\d km/));
    expect((await rows())[0]).toBe(late);
    expect(await row("51C-482.16")).toHaveTextContent("Chưa có chuyến. Chưa có vị trí");
    expect(screen.getByText("3 xe")).toBeInTheDocument();
    expect(screen.getByText(/^Cập nhật \d\d:\d\d$/)).toBeInTheDocument();
    // Trên bản đồ chỉ có xe đã biết vị trí.
    expect(within(screen.getByTestId("live-tracking-map")).queryByRole("group", { name: "51C-482.16" })).not.toBeInTheDocument();
  });

  it("lọc theo tình trạng, tìm không cần dấu, và bỏ lọc khi không có xe nào khớp", async () => {
    renderPage("?vehicleFilter=moving");

    expect(await rows()).toHaveLength(1);
    fireEvent.click(screen.getByText("Tất cả 3"));
    expect(await rows()).toHaveLength(3);
    fireEvent.click(screen.getByText("Ngừng 1"));
    expect(screen.getByTestId("address")).toHaveTextContent("vehicleFilter=stopped");
    fireEvent.change(screen.getByRole("textbox", { name: "Biển số, tài xế, chuyến" }), { target: { value: "tran quoc" } });
    expect(await screen.findByText("Không có xe nào khớp")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Bỏ lọc" }));
    expect(await rows()).toHaveLength(3);
    expect(screen.getByTestId("address").textContent).toBe("/tms/live-tracking");
  });

  it("chọn một xe thì mở thẻ có giờ đến, hàng trên xe, số gọi và lối vào chuyến", async () => {
    renderPage();
    fireEvent.click(await row("51D-117.03"));

    const card = await screen.findByRole("region", { name: "51D-117.03" });
    expect(screen.getByTestId("address")).toHaveTextContent("truck=1");
    expect(await within(card).findByText("2.600 trên 5.000 kg")).toBeInTheDocument();
    expect(within(card).getByRole("link", { name: "1021" })).toHaveAttribute("href", "/loads/show/l1");
    expect(within(card).getByText("Đang trên đường")).toBeInTheDocument();
    expect(within(card).getByText(/^\d\d:\d\d.*, hẹn \d\d:\d\d/)).toHaveClass("ant-typography-danger");
    expect(await within(card).findByRole("link", { name: /Gọi tài xế/ })).toHaveAttribute("href", "tel:0903112233");
    expect(within(card).getByRole("link", { name: "Mở chuyến" })).toHaveAttribute("href", "/trips/show/t310");
    expect(screen.getByTestId("route-count")).toHaveTextContent("1");

    fireEvent.click(within(card).getByRole("button", { name: "Xem tất cả xe" }));
    expect(screen.getByTestId("address").textContent).toBe("/tms/live-tracking");
  });

  it("đáy bản đồ có đủ các điểm dừng của xe đang chọn, điểm trễ được đánh dấu", async () => {
    renderPage("?truck=1");

    const progress = await screen.findByRole("region", { name: "Chuyến 310" });
    await waitFor(() => expect(progress).toHaveTextContent(/Dự kiến đến \d\d:\d\d.*Trễ 35 phút/));
    const [pickup, delivery] = within(progress).getAllByRole("listitem");
    expect(pickup).toHaveTextContent("Lấy hàng, Biên Hòa");
    expect(pickup).toHaveTextContent(/Đến .*rời /);
    expect(pickup).not.toHaveAttribute("aria-current");
    expect(delivery).toHaveAttribute("aria-current", "step");
    expect(delivery).toHaveClass("progress-step--late");
  });

  it("nhật ký chỉ ghi giờ đến và giờ rời đã có, mới nhất đứng đầu", async () => {
    renderPage("?truck=1");

    const log = within(await screen.findByTestId("trip-log"));
    expect(await log.findAllByRole("listitem")).toHaveLength(2);
    expect(log.getAllByRole("listitem")[0]).toHaveTextContent("Rời Biên Hòa");
    expect(log.getAllByRole("listitem")[1]).toHaveTextContent("Đến Biên Hòa");
  });

  it("chọn một xe thì các xe khác vẫn còn dấu trên bản đồ, nhưng chỉ vẽ tuyến của xe đó", async () => {
    renderPage("?truck=1");

    const map = within(screen.getByTestId("live-tracking-map"));
    expect(await map.findByRole("group", { name: "51C-290.45" })).toBeInTheDocument();
    await waitFor(() => expect(map.getByTestId("route-count")).toHaveTextContent("1"));
  });

  it("màn 1280 chỉ mở một cột: bấm xe trong danh sách thì sang cột chi tiết, đóng thẻ thì về danh sách", async () => {
    setScreenWidth(1280);
    renderPage();
    const late = await row("51D-117.03");
    expect(screen.getByRole("button", { name: "Mở cột Xe đang chọn" })).toBeInTheDocument();

    fireEvent.click(late);
    const card = await screen.findByRole("region", { name: "51D-117.03" });
    expect(card).toBeVisible();
    expect(screen.getByRole("button", { name: "Mở cột Đội xe" })).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Danh sách xe" })).not.toBeInTheDocument();

    fireEvent.click(within(card).getByRole("button", { name: "Xem tất cả xe" }));
    expect(await list()).toBeVisible();
    expect(screen.getByTestId("address").textContent).toBe("/tms/live-tracking");
  });

  it("xe trống thì mời xếp chuyến, xe ngừng thì mở hồ sơ xe", async () => {
    renderPage("?truck=2");
    expect(await screen.findByRole("link", { name: "Xếp chuyến" })).toHaveAttribute("href", "/tms/dispatch");
    fireEvent.click(await row("51C-290.45"));
    expect(await screen.findByRole("link", { name: "Mở hồ sơ xe" })).toHaveAttribute("href", "/trucks/show/3");
  });

  it("địa chỉ trỏ tới xe không có thì báo, không tự chọn xe khác", async () => {
    renderPage("?truck=missing");

    expect(await screen.findByText("Không tìm thấy xe này, hoặc bạn không có quyền xem.")).toBeInTheDocument();
    expect(screen.queryByTestId("live-tracking-details")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Xem tất cả xe" }));
    expect(screen.getByTestId("address").textContent).toBe("/tms/live-tracking");
  });

  it("lỗi tải xe thì có nút thử lại; lỗi tải chuyến thì vẫn xem được xe", async () => {
    backend.broken = new Set(["/api/trucks"]);
    brokenTrips = true;
    renderPage();
    const alert = await screen.findByText("Chưa tải được danh sách xe.");

    backend.broken = new Set();
    fireEvent.click(within(alert.closest<HTMLElement>(".ant-alert")!).getByRole("button", { name: "Thử lại" }));
    expect(await rows()).toHaveLength(3);
    expect(screen.getByText("Chưa tải được chuyến đang chạy nên chưa biết xe nào trễ.")).toBeInTheDocument();
  });

  it("chưa lấy được đường bộ thì nói rõ là nối thẳng và không ghi km", async () => {
    backend.replies.road = null;
    renderPage("?truck=1");

    const card = await screen.findByRole("region", { name: "51D-117.03" });
    expect(await within(card).findByText(/bản đồ nối thẳng các điểm dừng/)).toBeInTheDocument();
    expect(within(card).queryByText("Còn lại")).not.toBeInTheDocument();
  });

  it("không có quyền xem xe thì chỉ báo, không gọi danh sách và không dựng bản đồ", async () => {
    denied = new Set(["trucks:list"]);
    renderPage();

    expect(await screen.findByText("Bạn không có quyền xem danh sách xe.")).toBeInTheDocument();
    expect(screen.queryByTestId("live-tracking-map")).not.toBeInTheDocument();
  });

  it("đội chưa có xe nào thì nói rõ", async () => {
    backend.replies["/api/trucks"] = { items: [], totalItems: 0, totalPages: 1, currentPage: 1, pageSize: 100 };
    renderPage();
    expect(await screen.findByText("Chưa có xe nào")).toBeInTheDocument();
  });
});
