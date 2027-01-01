/** Gợi ý đổi thứ tự điểm dừng ở tab Theo dõi: đề xuất, áp dụng, hoàn tác và các lỗi. */
import { Refine, type DataProvider } from "@refinedev/core";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App as AntdApp } from "antd";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DispatchLayout } from "@/pages/tms-flow/DispatchLayout";
import { LiveTrackingPage } from "@/pages/tms-flow/LiveTrackingPage";
import { setScreenWidth } from "@/tests/fixtures/screenWidth";

type Row = Record<string, unknown>;

const backend = vi.hoisted(() => ({ replies: {} as Record<string, unknown> }));

vi.mock("@/lib/apiClient", () => ({
  getLogisticsApiClient: () => ({
    instance: {
      get: async (url: string) => {
        const reply = backend.replies[url];
        return { data: await (typeof reply === "function" ? reply() : reply ?? { items: [], totalItems: 0 }) };
      },
    },
  }),
}));
vi.mock("@/hooks/auth/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "tenant-1" } }) }));
vi.mock("@/api/routing/routing.api", () => ({
  fetchRouteEstimate: async (points: { latitude: number; longitude: number }[]) => backend.replies.road === null
    ? null
    : { coordinates: points.map(({ latitude, longitude }) => [longitude, latitude]), distanceMiles: 62, durationMinutes: 120 },
}));
vi.mock("@/components/map/MapShell", () => import("@/tests/fixtures/mapMocks"));
vi.mock("@/components/map/MapMarker", () => import("@/tests/fixtures/mapMocks"));
vi.mock("@/components/map/MapView", () => import("@/tests/fixtures/mapMocks"));
vi.mock("@/components/map/FleetRouteLayer", () => import("@/tests/fixtures/mapMocks"));
vi.mock("@/components/map/TerminalLayer", () => import("@/tests/fixtures/mapMocks"));
vi.mock("@/components/map/ProposedRouteLayer", () => import("@/tests/fixtures/mapMocks"));

const inMinutes = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
const CITIES: Row = { s1: "Biên Hòa", s2: "Tân An", s3: "Bến Lức", s4: "Mỹ Tho" };
const LATITUDE: Row = { s1: 10.9, s2: 10.53, s3: 10.64, s4: 10.3 };
const stop = (id: string, order: number, status = "PENDING"): Row => ({
  id, order, type: id === "s1" ? "PICKUP" : "DELIVERY", status, loadId: "l1", addressCity: CITIES[id], latitude: LATITUDE[id], longitude: 106.5,
});
const etaOf = (stopId: string, minutes: number): Row => ({
  stopId, eta: inMinutes(minutes), lateMinutes: stopId === "s4" ? 12 : 0, travelSecondsFromPrevious: 2_400, distanceMetersFromPrevious: 30_000,
});
const plan = (stopId: string, proposedSequence: number, minutes?: number): Row => ({ eta: minutes && inMinutes(minutes), proposedSequence, stopId });
const PROPOSED = [plan("s1", 1), plan("s3", 2, 40), plan("s2", 3, 70), plan("s4", 4, 100)];

let denied = new Set<string>();
let order: string[] = [];
let locked = new Set<string>();
let version = 3;
let sent: { method: string; url: string; values: unknown }[] = [];
let preview: () => unknown = () => null;
let onReorder: () => void = () => undefined;

const renderPage = () => {
  const custom = async ({ method, payload, url }: { method: string; payload?: { stopIds?: string[] }; url: string }) => {
    if (method === "get") return { data: [] };
    sent.push({ method, url, values: payload });
    if (url.endsWith("/route-preview")) return { data: preview() };
    onReorder();
    order = payload!.stopIds!;
    version += 1;
    return { data: { tripId: "t310", tripVersion: version, stops: [] } };
  };
  const dataProvider = {
    custom,
    getApiUrl: () => "",
    getList: async ({ filters = [], resource }: { filters?: { value: string }[]; resource: string }) => {
      const data = resource === "trips" && filters.some(({ value }) => value === "IN_PROGRESS")
        ? [{ id: "t310", number: 310, name: "Tuyến Mỹ Tho", status: "IN_PROGRESS", truckId: "1", version }]
        : [];
      return { data, total: data.length };
    },
    getMany: async ({ ids }: { ids: string[] }) => ({ data: ids.map((id) => ({ id, number: 1021 })) }),
    getOne: async ({ id }: { id: string }) => ({ data: { id, phoneNumber: "0903 112 233" } }),
  } as unknown as DataProvider;
  return render(
    <MemoryRouter initialEntries={["/tms/live-tracking?truck=1"]}>
      <Refine
        accessControlProvider={{ can: async ({ action, resource }) => ({ can: !denied.has(`${resource}:${action}`) }) }}
        dataProvider={dataProvider}
        options={{ disableTelemetry: true, reactQuery: { clientConfig: { defaultOptions: { queries: { retry: false } } } } }}
      >
        <AntdApp>
          <Routes>
            <Route element={<DispatchLayout />}>
              <Route element={<LiveTrackingPage />} path="/tms/live-tracking" />
            </Route>
          </Routes>
        </AntdApp>
      </Refine>
    </MemoryRouter>,
  );
};

const previews = () => sent.filter(({ url }) => url.endsWith("/route-preview"));
const reorders = () => sent.filter(({ url }) => url.endsWith("/stops/order"));
const progressNames = () =>
  within(screen.getByRole("region", { name: "Chuyến 310" })).getAllByRole("listitem").map((item) => item.textContent);

beforeEach(() => {
  setScreenWidth(1440);
  denied = new Set();
  order = ["s1", "s2", "s3", "s4"];
  locked = new Set();
  version = 3;
  sent = [];
  preview = () => ({
    feasible: true, limitations: ["CAPACITY_NOT_EVALUATED"], proposedOrder: PROPOSED,
    totals: { distanceMeters: 82_000, travelSeconds: 6_000 }, tripVersion: version,
  });
  onReorder = () => undefined;
  backend.replies = {
    "/api/trucks": {
      items: [{
        id: "1", number: "51D-117.03", licensePlate: "51D-117.03", status: "IN_USE", type: "BOX_TRUCK", vehicleCapacity: 5000, mainDriverId: "d1",
        mainDriverName: "Trần Quốc Bảo", currentLocationLatitude: 10.7, currentLocationLongitude: 106.5,
      }],
      totalItems: 1, totalPages: 1, currentPage: 1, pageSize: 100,
    },
    "/api/trips/t310/stops": () =>
      order.map((id, index) => stop(id, index + 1, id === "s1" ? "DEPARTED" : locked.has(id) ? "ARRIVED" : "PENDING")),
    "/api/trips/t310/eta": () => ({
      serviceMinutesPerStop: 15,
      stops: order.filter((id) => id !== "s1").map((id, index) => etaOf(id, [40, 75, 112][index])),
    }),
  };
});
afterEach(() => vi.unstubAllGlobals());

describe("Theo dõi: đổi thứ tự điểm dừng", () => {
  it("đề xuất: nêu điểm đổi chỗ, trước và sau, kèm giới hạn; chưa bấm thì chưa gửi lệnh đổi", async () => {
    renderPage();
    const card = await screen.findByRole("region", { name: "Đổi thứ tự điểm dừng" });
    expect(card).toHaveTextContent("Đưa “Giao hàng, Bến Lức” lên trước “Giao hàng, Tân An”. Xe tới điểm cuối sớm hơn 12 phút.");
    expect(card).toHaveTextContent(/Thời gian lái.*2 giờ.*1 giờ 40 phút/u);
    expect(card).toHaveTextContent(/Quãng đường.*90 km.*82 km/u);
    expect(card).toHaveTextContent("Chưa kiểm tra giờ cấm tải trên đường đi.");
    expect(card).toHaveTextContent("Chưa kiểm tra tải trọng xe theo thứ tự này");
    expect(within(card).getByText("Gợi ý")).toBeInTheDocument();
    expect(within(card).getByText("Trễ 12 phút")).toBeInTheDocument();
    expect(card).not.toHaveTextContent(/tối ưu|tốt nhất|AI/u);
    expect(await screen.findByTestId("proposed-route")).toHaveTextContent("still");
    expect(screen.getByText("Tuyến đề xuất")).toBeInTheDocument();
    expect(previews()).toHaveLength(1);
    expect(previews()[0].values).toEqual({ objective: "MIN_DURATION", respectTimeWindows: true, serviceMinutesPerStop: 15 });
    expect(reorders()).toHaveLength(0);
  });

  it("áp dụng: vẽ tuyến mới trong lúc gửi, máy chủ nhận rồi mới báo đã đổi; hoàn tác trả lại thứ tự cũ", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Áp dụng thứ tự này" }));
    expect(await screen.findByRole("button", { name: /Đang đổi thứ tự/u })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Bỏ qua" })).toBeDisabled();
    await waitFor(() => expect(screen.getByTestId("proposed-route")).toHaveTextContent("drawing"));
    expect(progressNames()[1]).toContain("Tân An");

    const done = await screen.findByRole("region", { name: /^Đã đổi thứ tự lúc \d\d:\d\d/u });
    expect(reorders()[0].values).toEqual({ expectedVersion: 3, stopIds: ["s1", "s3", "s2", "s4"] });
    expect(done).toHaveFocus();
    expect(done).toHaveTextContent("App chưa tự báo cho tài xế.");
    expect(done).toHaveTextContent(/Tính lúc \d\d:\d\d\./u);
    expect(await within(done).findByRole("link", { name: /Gọi tài xế/u })).toHaveAttribute("href", "tel:0903112233");
    expect(progressNames()[1]).toContain("Bến Lức");
    expect(screen.queryByTestId("proposed-route")).not.toBeInTheDocument();
    expect(previews()).toHaveLength(1);

    fireEvent.click(within(done).getByRole("button", { name: "Hoàn tác" }));
    await waitFor(() => expect(reorders()[1]?.values).toEqual({ expectedVersion: 4, stopIds: ["s1", "s2", "s3", "s4"] }));
    await waitFor(() => expect(screen.queryByTestId("stop-reorder")).not.toBeInTheDocument());
    expect(progressNames()[1]).toContain("Tân An");
  });

  it("máy chủ đã nhận nhưng số liệu chưa tải lại xong thì thẻ vẫn đứng yên ở trạng thái đang đổi", async () => {
    const readStops = backend.replies["/api/trips/t310/stops"] as () => unknown;
    let release = () => undefined as void;
    onReorder = () => {
      const held = new Promise<void>((resolve) => { release = resolve; });
      backend.replies["/api/trips/t310/stops"] = async () => { await held; return readStops(); };
    };
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Áp dụng thứ tự này" }));
    await waitFor(() => expect(version).toBe(4));
    await new Promise((resolve) => window.setTimeout(resolve, 1_200));
    expect(screen.getByRole("button", { name: /Đang đổi thứ tự/u })).toBeDisabled();
    expect(screen.getByTestId("proposed-route")).toHaveTextContent("drawing");
    release();
    expect(await screen.findByRole("region", { name: /^Đã đổi thứ tự lúc/u })).toBeInTheDocument();
    expect(previews()).toHaveLength(1);
  });

  it("xe đã tới thêm một điểm sau khi áp dụng thì không còn nút hoàn tác", async () => {
    onReorder = () => { locked = new Set(["s3"]); };
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Áp dụng thứ tự này" }));
    const done = await screen.findByRole("region", { name: /^Đã đổi thứ tự lúc/u });
    expect(within(done).queryByRole("button", { name: "Hoàn tác" })).not.toBeInTheDocument();
  });

  it("chuyến vừa có người sửa thì tải lại, tính lại và vẫn ở trạng thái đề xuất", async () => {
    onReorder = () => {
      version = 4;
      throw { code: "VERSION_CONFLICT", message: "stale", statusCode: 409 };
    };
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Áp dụng thứ tự này" }));
    expect(await screen.findByText(/Chuyến vừa có thay đổi/u)).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /Áp dụng thứ tự này/u })).toBeEnabled();
    expect(previews()).toHaveLength(2);
    expect(screen.queryByText(/Đã đổi thứ tự/u)).not.toBeInTheDocument();
  });

  it.each([
    ["LOCKED_STOP_MOVED", 409, /Xe đã tới một điểm/u],
    ["TRIP_IMMUTABLE_STATUS", 422, /Chuyến đã đóng/u],
  ])("lỗi %s thì nói rõ và ẩn thẻ", async (code, statusCode, message) => {
    onReorder = () => { throw { code, message: code, statusCode }; };
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Áp dụng thứ tự này" }));
    expect(await screen.findByText(message)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByTestId("stop-reorder")).not.toBeInTheDocument());
  });

  it("bỏ qua thì ẩn thẻ và không hỏi lại", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Bỏ qua" }));
    expect(screen.queryByTestId("stop-reorder")).not.toBeInTheDocument();
    expect(previews()).toHaveLength(1);
  });

  it("chưa lấy được đường bộ thì nói tuyến chỉ nối thẳng", async () => {
    backend.replies.road = null;
    renderPage();
    const card = await screen.findByRole("region", { name: "Đổi thứ tự điểm dừng" });
    expect(await within(card).findByText(/nối thẳng các điểm dừng/u)).toBeInTheDocument();
  });

  it.each([
    ["đổi mà không sớm hơn", () => ({ feasible: true, proposedOrder: PROPOSED.map((item, index) => ({ ...item, eta: index ? inMinutes(111) : undefined })), tripVersion: 3 })],
    ["chưa cài dịch vụ tính đường", () => { throw { code: "ROUTING_NOT_CONFIGURED", message: "down", statusCode: 503 }; }],
  ])("%s thì không hiện thẻ, không báo lỗi", async (_, reply) => {
    preview = reply;
    renderPage();
    await waitFor(() => expect(previews()).toHaveLength(1));
    await screen.findByTestId("trip-log");
    expect(screen.queryByTestId("stop-reorder")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("không được sửa chuyến, hoặc còn dưới ba điểm, thì không gọi tính thử", async () => {
    denied = new Set(["trips:edit"]);
    const first = renderPage();
    await screen.findByTestId("trip-log");
    first.unmount();

    denied = new Set();
    order = ["s1", "s2", "s4"];
    renderPage();
    await screen.findByTestId("trip-log");
    expect(previews()).toHaveLength(0);
  });
});
