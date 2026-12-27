import { QueryClient } from "@tanstack/react-query";
import { Refine, type DataProvider } from "@refinedev/core";
import routerProvider from "@refinedev/react-router-v6";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App as AntdApp } from "antd";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TripQuickView } from "@/components/trips/TripQuickView";
import { ApiHttpError } from "@/lib/httpError";
import { initializeAppI18n } from "@/locales";

vi.mock("@/components/trips/show/TripRouteMapPanel", () => ({
  TripRouteMapPanel: ({ compact }: { compact?: boolean }) => <div data-testid="map">{compact ? "nhỏ" : "lớn"}</div>,
}));

const trip = {
  id: "t1", number: 310, name: "Biên Hòa đi Mỹ Tho", status: "IN_PROGRESS", totalDistance: 63.4,
  actualDistanceMiles: 24.9, emptyMiles: 7.5, truckId: "x1", truckNumber: "51D-117.03",
  dispatchedAt: "2026-12-24T10:20:00+07:00", version: 1,
};
const stops = [
  { id: "s2", tripId: "t1", order: 2, type: "DELIVERY", status: "PENDING", addressCity: "Mỹ Tho", appointmentEnd: "2026-12-24T15:00:00+07:00" },
  { id: "s1", tripId: "t1", order: 1, type: "PICKUP", status: "DEPARTED", addressCity: "Biên Hòa" },
];
const eta = {
  tripId: "t1", tripStatus: "IN_PROGRESS", computedAt: "2026-12-24T13:09:00+07:00", serviceMinutesPerStop: 0,
  limitations: ["START_LOCATION_INFERRED"],
  stops: [{ stopId: "s2", type: "DELIVERY", order: 2, status: "PENDING", etaSource: "ROUTED", eta: "2026-12-24T15:35:00+07:00", lateMinutes: 35 }],
};
const drivers = [
  { id: "d1", tripId: "t1", driverId: "u1", driverName: "Tài xế một", assignmentType: "PRIMARY", isActive: true },
  { id: "d2", tripId: "t1", driverId: "u2", driverName: "Tài xế đã đổi", assignmentType: "PRIMARY", isActive: false },
];

const state = {
  can: true,
  record: trip as Record<string, unknown>,
  custom: {} as Record<string, unknown>,
  getOne: vi.fn(),
  custom_: vi.fn(),
};
const onClose = vi.fn();
const Address = () => <output data-testid="address">{useLocation().pathname}</output>;

async function renderDrawer(id: string | undefined = "t1") {
  const i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
  const dataProvider = {
    getApiUrl: () => "",
    getOne: state.getOne,
    custom: state.custom_,
  } as unknown as DataProvider;
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={["/trips"]}>
        <Refine
          accessControlProvider={{ can: async () => ({ can: state.can }) }}
          dataProvider={dataProvider}
          routerProvider={routerProvider}
          options={{ disableTelemetry: true, reactQuery: { clientConfig: new QueryClient({ defaultOptions: { queries: { retry: false } } }) } }}
          resources={[{ name: "trips", list: "/trips", show: "/trips/show/:id", edit: "/trips/edit/:id" }]}
        >
          <AntdApp>
            <TripQuickView id={id} onClose={onClose} />
            <Address />
          </AntdApp>
        </Refine>
      </MemoryRouter>
    </I18nextProvider>,
  );
}

describe("TripQuickView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.can = true;
    state.record = trip;
    state.custom = { stops, eta, drivers };
    state.getOne.mockImplementation(async ({ resource }: { resource: string }) => ({
      data: resource === "drivers" ? { id: "u1", phoneNumber: "0903 555 218" } : state.record,
    }));
    state.custom_.mockImplementation(async ({ url }: { url: string }) => {
      const value = state.custom[url.split("/").at(-1) ?? ""];
      if (value instanceof Error) throw value;
      return { data: value };
    });
  });

  it("chuyến trễ: điểm kế tiếp, giờ dự kiến, số phút trễ, tài xế đang chạy và số km", async () => {
    await renderDrawer();
    const drawer = await screen.findByRole("dialog", { name: /310/ });

    expect(await within(drawer).findByText("Trễ 35 phút")).toBeInTheDocument();
    expect(within(drawer).getByRole("status", { name: "Đang chạy" })).toBeInTheDocument();
    expect(within(drawer).getByTestId("map")).toHaveTextContent("nhỏ");
    expect(within(drawer).getByText("Mỹ Tho")).toBeInTheDocument();
    expect(within(drawer).getByText("1 trên 2 điểm")).toBeInTheDocument();
    expect(await within(drawer).findByText("Tài xế một")).toBeInTheDocument();
    expect(within(drawer).queryByText(/Tài xế đã đổi/)).not.toBeInTheDocument();
    expect(await within(drawer).findByRole("link", { name: "0903 555 218" })).toHaveAttribute("href", "tel:0903555218");
    expect(within(drawer).getByText("40,1 km trên 102 km")).toBeInTheDocument();
    expect(within(drawer).getByText("62 km")).toBeInTheDocument();
    expect(within(drawer).getByText(/Chưa có GPS xe/)).toBeInTheDocument();
  });

  it("backend chưa tính được giờ đến thì nói rõ, không báo trễ và phần khác vẫn hiện", async () => {
    state.custom.eta = new ApiHttpError({ code: "", message: "Routing unavailable", requestId: "", statusCode: 503 });
    await renderDrawer();

    expect(await screen.findByText("Chưa tính được giờ đến")).toBeInTheDocument();
    expect(screen.queryByText(/Trễ/)).not.toBeInTheDocument();
    expect(screen.getByText("51D-117.03")).toBeInTheDocument();
  });

  it("chuyến đã đóng thì không hỏi giờ dự kiến và không cho sửa", async () => {
    state.record = { ...trip, status: "COMPLETED", completedAt: "2026-12-24T16:00:00+07:00" };
    state.custom.stops = stops.map((stop) => ({ ...stop, status: "DEPARTED" }));
    await renderDrawer();

    expect(await screen.findByText("Xe đã rời mọi điểm dừng")).toBeInTheDocument();
    expect(state.custom_.mock.calls.some(([request]) => String(request.url).endsWith("/eta"))).toBe(false);
    expect(screen.queryByRole("button", { name: "Sửa" })).not.toBeInTheDocument();
  });

  it("nút Sửa mở trang sửa chuyến", async () => {
    await renderDrawer();
    fireEvent.click(await screen.findByRole("button", { name: "Sửa" }));
    expect(screen.getByTestId("address")).toHaveTextContent("/trips/edit/t1");
  });

  it("không có quyền xem thì không gọi API chuyến nào", async () => {
    state.can = false;
    await renderDrawer();

    await waitFor(() => expect(screen.getByRole("dialog")).toHaveTextContent(/quyền/));
    expect(state.getOne).not.toHaveBeenCalled();
    expect(state.custom_).not.toHaveBeenCalled();
  });

  it("tải chuyến lỗi thì cho thử lại", async () => {
    state.getOne.mockRejectedValueOnce(new ApiHttpError({ code: "", message: "boom", requestId: "", statusCode: 500 }));
    await renderDrawer();

    fireEvent.click(await screen.findByRole("button", { name: /Thử lại/ }));
    expect(await screen.findByText("Mỹ Tho")).toBeInTheDocument();
  });
});
