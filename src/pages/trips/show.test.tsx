import { Refine, type DataProvider } from "@refinedev/core";
import routerProvider from "@refinedev/react-router-v6";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App as AntdApp } from "antd";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/httpError";
import { initializeAppI18n } from "@/locales";
import { TripShow } from "@/pages/trips/show";
import { formatTimeAndDay } from "@/utils/formatters/dateTime";

vi.mock("@/components/trips/show/TripRouteMapPanel", () => ({ TripRouteMapPanel: () => <div data-testid="map" /> }));

const baseTrip = {
  id: "t1", number: 312, name: "Dĩ An đi Cần Thơ", status: "IN_PROGRESS", version: 2,
  totalDistance: 118.68, plannedDistanceMiles: 118.68, loadedMiles: 0, emptyMiles: 7.46, actualDistanceMiles: null,
  truckId: "x1", truckNumber: "XE-12",
};
const baseStops = [
  { id: "s1", tripId: "t1", loadId: "l1", order: 1, type: "PICKUP", status: "ARRIVED", addressLine1: "KCN Sóng Thần 2", addressCity: "Dĩ An", arrivedAt: "2026-12-24T14:02:00+07:00", appointmentEnd: "2026-12-24T14:00:00+07:00" },
  { id: "s2", tripId: "t1", loadId: "l2", order: 2, type: "PICKUP", status: "PENDING", addressCity: "Dĩ An" },
  { id: "s3", tripId: "t1", loadId: "l2", order: 3, type: "DELIVERY", status: "PENDING", addressCity: "Cái Răng" },
  { id: "s4", tripId: "t1", loadId: "l1", order: 4, type: "DELIVERY", status: "PENDING", addressCity: "Cần Thơ" },
];
const records: Record<string, Record<string, unknown>> = {
  "loads/l1": { id: "l1", number: 1025, weightLbs: 2645.55, volumeCuft: 100 },
  "loads/l2": { id: "l2", number: 1024, weightLbs: 8818.49, volumeCuft: 200 },
  "trucks/x1": { id: "x1", number: "XE-12", licensePlate: "51C-482.16", type: "BOX_TRUCK", vehicleCapacity: 8000 },
  "drivers/d1": { id: "d1", phoneNumber: "0900 000 000" },
};
const drivers = [
  { id: "a1", tripId: "t1", driverId: "d1", driverName: "Tài xế Một", assignmentType: "PRIMARY", isActive: true },
  { id: "a2", tripId: "t1", driverId: "d2", driverName: "Tài xế Hai", assignmentType: "SECONDARY", isActive: true },
  { id: "a3", tripId: "t1", driverId: "d3", driverName: "Tài xế Cũ", assignmentType: "PRIMARY", isActive: false },
];

const state = {
  denied: new Set<string>(),
  stops: baseStops as Array<Record<string, unknown>>,
  trip: baseTrip as Record<string, unknown>,
  tripError: undefined as Error | undefined,
};
const custom = vi.fn();

const Address = () => <output data-testid="address">{useLocation().pathname}</output>;

async function renderPage() {
  const i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
  const getOne = async ({ id, resource }: { id: unknown; resource: string }) => {
    if (resource !== "trips") return { data: records[`${resource}/${String(id)}`] };
    if (state.tripError) throw state.tripError;
    return { data: state.trip };
  };
  const dataProvider = {
    getApiUrl: () => "",
    getOne,
    getMany: async ({ ids, resource }: { ids: unknown[]; resource: string }) => ({
      data: ids.map((id) => records[`${resource}/${String(id)}`]),
    }),
    custom,
  } as unknown as DataProvider;

  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={["/trips/show/t1"]}>
        <Refine
          accessControlProvider={{ can: async ({ action, resource }) => ({ can: !state.denied.has(`${resource}:${action}`) }) }}
          dataProvider={dataProvider}
          options={{ disableTelemetry: true, reactQuery: { clientConfig: { defaultOptions: { queries: { retry: false } } } } }}
          resources={[{ name: "trips", list: "/trips", show: "/trips/show/:id", edit: "/trips/edit/:id" }]}
          routerProvider={routerProvider}
        >
          <AntdApp>
            <Routes>
              <Route element={<TripShow />} path="/trips/show/:id" />
              <Route element={null} path="*" />
            </Routes>
            <Address />
          </AntdApp>
        </Refine>
      </MemoryRouter>
    </I18nextProvider>,
  );
}

describe("Chi tiết chuyến", () => {
  beforeEach(() => {
    state.denied = new Set();
    state.stops = baseStops;
    state.trip = baseTrip;
    state.tripError = undefined;
    custom.mockReset().mockImplementation(async ({ method, url }: { method: string; url: string }) => {
      if (method === "post") return { data: {} };
      if (url.endsWith("/stops")) return { data: state.stops };
      if (url.endsWith("/drivers")) return { data: drivers };
      if (url.endsWith("/eta")) {
        return {
          data: {
            tripId: "t1", tripStatus: "IN_PROGRESS", computedAt: "", serviceMinutesPerStop: 0, limitations: [],
            stops: [
              { stopId: "s3", eta: "2026-12-24T18:50:00+07:00", lateMinutes: 20 },
              { stopId: "s4", eta: "2026-12-24T19:45:00+07:00", lateMinutes: null },
            ],
          },
        };
      }
      return { data: {} };
    });
  });

  it("đầu trang có đường dẫn về danh sách, trạng thái và tóm tắt tuyến", async () => {
    await renderPage();

    expect(await screen.findByRole("heading", { name: "Chuyến 312" })).toBeInTheDocument();
    expect(await screen.findByText("Dĩ An đến Cần Thơ, 2 đơn, 191 km")).toBeInTheDocument();
    expect(screen.getAllByText("Đang chạy").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Quay lại" }));
    expect(screen.getByTestId("address")).toHaveTextContent("/trips");
  });

  it("chỉ có một nút cho việc kế tiếp, bấm thì ghi đúng mốc của điểm hiện tại", async () => {
    await renderPage();
    const button = await screen.findByTestId("trip-next-step");

    expect(button).toHaveTextContent("Bắt đầu xếp");
    expect(screen.getByText("Bước tiếp theo: bắt đầu xếp")).toBeInTheDocument();
    expect(screen.getByText(/Điểm 1, KCN Sóng Thần 2, Dĩ An\..*không sửa lại được/)).toBeInTheDocument();

    fireEvent.click(button);
    await waitFor(() =>
      expect(custom).toHaveBeenCalledWith(
        expect.objectContaining({ method: "post", url: "/api/trip-stops/s1/start-service" }),
      ),
    );
    expect(custom.mock.calls.filter(([request]) => request.method === "post")).toHaveLength(1);
  });

  it("điểm dừng có số đơn, giờ thật hoặc giờ dự kiến, và báo trễ theo backend", async () => {
    await renderPage();
    const stops = await screen.findByTestId("trip-stops-timeline");

    expect(await within(stops).findAllByRole("link", { name: "Đơn 1025" })).toHaveLength(2);
    expect(
      within(screen.getByTestId("stop-card-s1")).getByText(
        `Đến ${formatTimeAndDay("2026-12-24T14:02:00+07:00", "vi-VN")}, hẹn ${formatTimeAndDay("2026-12-24T14:00:00+07:00", "vi-VN")}`,
      ),
    ).toBeInTheDocument();
    const late = screen.getByTestId("stop-card-s3");
    expect(
      await within(late).findByText(
        `Dự kiến ${formatTimeAndDay("2026-12-24T18:50:00+07:00", "vi-VN")}`,
      ),
    ).toBeInTheDocument();
    expect(within(late).getByText("Trễ 20 phút")).toBeInTheDocument();
    expect(within(screen.getByTestId("stop-card-s4")).queryByText(/Trễ/)).not.toBeInTheDocument();
  });

  it("hàng trên xe, số liệu, xe và tài xế lấy từ dữ liệu thật, đổi ra kg, m³ và km", async () => {
    await renderPage();

    expect(await screen.findByText("Đơn 1024 giao trước nên xếp gần cửa.")).toBeInTheDocument();
    const figures = screen.getByTestId("trip-figures");
    expect(await within(figures).findByText("5.200 trên 8.000 kg, 65%")).toBeInTheDocument();
    expect(within(figures).getByText("8,5 m³")).toBeInTheDocument();
    expect(within(figures).getByText("12 km")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Tài xế Một" })).toHaveAttribute("href", "/drivers/show/d1");
    expect(await screen.findByRole("link", { name: /Gọi tài xế/ })).toHaveAttribute("href", "tel:0900000000");
    expect(screen.getByText("Tài xế Hai")).toBeInTheDocument();
    expect(screen.queryByText(/Tài xế Cũ/)).not.toBeInTheDocument();
  });

  it("người không được sửa chuyến thì không có nút ghi mốc, sửa hay gắn đơn", async () => {
    state.denied = new Set(["trips:edit"]);
    await renderPage();

    expect(await screen.findByText(/Bạn không có quyền ghi mốc giờ/)).toBeInTheDocument();
    expect(screen.queryByTestId("trip-next-step")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Sửa/ })).not.toBeInTheDocument();
    expect(screen.queryByTestId("trip-attach-load-toggle")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Lịch sử phân công/ })).toBeInTheDocument();
  });

  it("chuyến hoàn thành thì mời lập hóa đơn, không còn nút ghi mốc", async () => {
    state.trip = { ...baseTrip, status: "COMPLETED", completedAt: "2026-12-24T20:15:00+07:00" };
    state.stops = baseStops.map((stop) => ({ ...stop, status: "DEPARTED" }));
    await renderPage();

    expect(await screen.findByText("Chuyến đã hoàn thành")).toBeInTheDocument();
    expect(screen.queryByTestId("trip-next-step")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lập hóa đơn" }));
    expect(screen.getByTestId("address")).toHaveTextContent("/invoices/create");
  });

  it("mọi điểm đã xong nhưng backend chưa đổi trạng thái thì nói rõ điều đó", async () => {
    state.stops = baseStops.map((stop) => ({ ...stop, status: "DEPARTED" }));
    await renderPage();
    expect(await screen.findByText(/chưa có lệnh hoàn thành chuyến/)).toBeInTheDocument();
  });

  it("chuyến chưa có điểm dừng, chuyến đã hủy và dữ liệu không nhất quán đều có lời giải thích", async () => {
    state.stops = [];
    state.trip = { ...baseTrip, status: "PLANNED", completedAt: "2026-11-01T00:00:00Z" };
    const first = await renderPage();
    expect(await screen.findByText("Gắn đơn hàng để có điểm lấy và điểm giao.")).toBeInTheDocument();
    expect(screen.getByText(/Dữ liệu không nhất quán/)).toBeInTheDocument();
    first.unmount();

    state.trip = { ...baseTrip, status: "CANCELLED" };
    await renderPage();
    expect(await screen.findByText("Chuyến đã hủy")).toBeInTheDocument();
  });

  it("không có quyền và lỗi tải trang hiện đúng tình trạng, lỗi thì thử lại được", async () => {
    state.tripError = new ApiHttpError({ code: "", message: "boom", requestId: "", statusCode: 500 });
    const first = await renderPage();
    const retry = await screen.findByRole("button", { name: /Thử lại/ });
    state.tripError = undefined;
    fireEvent.click(retry);
    expect(await screen.findByRole("heading", { name: "Chuyến 312" })).toBeInTheDocument();
    first.unmount();

    state.tripError = new ApiHttpError({ code: "", message: "no", requestId: "", statusCode: 403 });
    await renderPage();
    expect((await screen.findAllByText(/không có quyền/i)).length).toBeGreaterThan(0);
  });
});
