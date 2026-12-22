import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import { parseTableParams } from "@refinedev/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { initializeAppI18n } from "@/locales";

import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { KpiStrip } from "@/components/dashboard/KpiStrip";
import { OperationsBrief } from "@/components/dashboard/OperationsBrief";
import { FleetStatusCard } from "@/components/dashboard/FleetStatusCard";
import { DispatchTimeline } from "@/components/dashboard/DispatchTimeline";
import { OperationsDashboardView } from "@/components/dashboard/OperationsDashboardView";
import type { KpiItemProps } from "@/types/dashboard/primitives.types";
import { ApiHttpError } from "@/lib/httpError";

const dashboardDataState = vi.hoisted(() => ({
  otd: { data: { otdPercentage: 94 } as unknown, isLoading: false, error: null as unknown },
  delays: { data: { totalLateLoads: 3 } as unknown, isLoading: false, error: null as unknown },
  exceptions: { data: { totalExceptions: 2 } as unknown, isLoading: false, error: null as unknown },
  refetchAll: vi.fn(),
}));

const tmsLoadsState = vi.hoisted(() => ({
  data: undefined as
    | {
        collection: { items: unknown[]; totalItems: number; truncated: boolean };
        shipments: unknown[];
        generatedAt: number;
      }
    | undefined,
  isLoading: false,
  error: null as unknown,
  refetch: vi.fn(),
}));

// Helper to set viewport
const setViewport = (width: number, height = 800) => {
  Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: width });
  Object.defineProperty(window, "innerHeight", { writable: true, configurable: true, value: height });
  window.dispatchEvent(new Event("resize"));
};

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

let testI18n: Awaited<ReturnType<typeof initializeAppI18n>>;

const renderWithProviders = (ui: React.ReactElement) => {
  const queryClient = createTestQueryClient();
  return render(
    <I18nextProvider i18n={testI18n}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>{ui}</MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  );
};

const SearchLocationProbe = () => {
  const location = useLocation();
  return <output data-testid="search-location">{location.pathname}{location.search}</output>;
};

// Mock Refine core hooks used by DashboardHeader & OperationsDashboardView
vi.mock("@/hooks/useCurrentUser", () => ({
  useCurrentUser: () => ({
    data: { id: "u-1", name: "Nguyễn Văn Điều Phối", email: "dispatcher@logistics.com", roles: ["DISPATCHER"] },
    isLoading: false,
  }),
}));

vi.mock("@/hooks/useCurrentTenant", () => ({
  useCurrentTenant: () => ({
    tenant: { id: "t-1", tenantName: "Logistics Hub Miền Nam" },
  }),
}));

vi.mock("@/features/reports/hooks/useExecutiveReportData", () => ({
  useExecutiveReportData: () => ({
    data: {
      companyName: "LogisticsX",
      from: "2026-07-01",
      to: "2026-12-18",
      exportedAt: "2026-12-20 00:00:00",
      executive: { data: null, error: null },
      revenue: { data: null, error: null },
      costs: { data: null, error: null },
      receivables: { data: null, error: null },
    },
    isLoading: false,
    isFetching: false,
    isForbidden: false,
    refetch: vi.fn(),
  }),
}));


beforeAll(async () => {
  testI18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
});

vi.mock("@/hooks/dashboard/useDashboardData", () => ({
  useDashboardData: () => dashboardDataState,
}));

vi.mock("@/hooks/dashboard/useEconomicOverview", () => {
  const block = { isLoading: false, error: null, isForbidden: false };
  return {
    useEconomicOverview: () => ({
      period: { from: "2026-07-01", to: "2026-12-18" },
      preset: "6m",
      series: [],
      summary: {
        totalRevenue: 0,
        totalCost: null,
        netProfit: null,
        marginPercent: null,
        growthRate: null,
        otdPercent: null,
        onTimeLoads: 0,
        eligibleLoads: 0,
      },
      corridors: [],
      drivers: [],
      driversAreSample: false,
      financial: block,
      otd: block,
      lanes: block,
      ranking: block,
    }),
  };
});

vi.mock("@/hooks/tms-flow/useTmsQueries", () => ({
  useTmsLoads: () => tmsLoadsState,
  useTmsTrucks: () => ({ data: { items: [] }, isLoading: false, isError: false }),
}));

vi.mock("@/hooks/dashboard/usePriorityShipments", () => ({
  usePriorityShipments: () => ({
    shipments: [],
    locale: "vi",
    isLoading: false,
    isUnavailable: true,
    error: undefined,
    retry: vi.fn(),
  }),
}));

vi.mock("react-map-gl/maplibre", () => ({
  default: ({ children }: { children?: React.ReactNode }) => <div data-testid="maplibre-map">{children}</div>,
  NavigationControl: () => <div data-testid="navigation-control" />,
  Source: ({ children }: { children?: React.ReactNode }) => <div data-testid="map-source">{children}</div>,
  Layer: () => <div data-testid="map-layer" />,
}));

describe("Dashboard & Operations Responsive Verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dashboardDataState.otd = { data: { otdPercentage: 94 }, isLoading: false, error: null };
    dashboardDataState.delays = { data: { totalLateLoads: 3 }, isLoading: false, error: null };
    dashboardDataState.exceptions = { data: { totalExceptions: 2 }, isLoading: false, error: null };

    const now = Date.now();
    const shipments = [
      ...Array.from({ length: 7 }, () => ({ status: "in_transit", risk: "none", assignedTruckId: "truck" })),
      ...Array.from({ length: 4 }, () => ({ status: "assigned", risk: "delayed", assignedTruckId: "truck" })),
      ...Array.from({ length: 5 }, () => ({ status: "assigned", risk: "at_risk", assignedTruckId: "truck" })),
      ...Array.from({ length: 8 }, () => ({ status: "delivered", risk: "none", deliveredAt: new Date(now).toISOString(), assignedTruckId: "truck" })),
    ];
    tmsLoadsState.data = {
      collection: { items: shipments, totalItems: shipments.length, truncated: false },
      shipments,
      generatedAt: now,
    };
    tmsLoadsState.isLoading = false;
    tmsLoadsState.error = null;
  });

  describe("1. DashboardHeader responsive controls", () => {
    it("renders greeting, search trigger, and monitoring pill across viewports", () => {
      const viewports = [375, 414, 768, 1024, 1440];

      viewports.forEach((width) => {
        setViewport(width);
        const { unmount } = renderWithProviders(
          <DashboardHeader approvalsCount={3} monitoringCount={28} />,
        );

        expect(screen.getByText(/Giám sát 28/)).toBeInTheDocument();
        expect(screen.getByText(/Tìm chuyến hàng, tài xế/)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Tìm chuyến hàng, tài xế" })).toHaveAttribute(
          "aria-keyshortcuts",
          "Meta+K Control+K",
        );
        expect(screen.getByRole("button", { name: /Tạo đơn hàng/ })).toBeInTheDocument();

        unmount();
      });
    });

    it("opens quick search from Ctrl+K and Meta+K", async () => {
      const firstRender = renderWithProviders(<DashboardHeader />);

      fireEvent.keyDown(window, { key: "k", ctrlKey: true });
      expect(await screen.findByPlaceholderText(/Nhập mã đơn hàng/)).toBeInTheDocument();

      firstRender.unmount();
      renderWithProviders(<DashboardHeader />);
      fireEvent.keyDown(window, { key: "k", metaKey: true });
      expect(await screen.findByPlaceholderText(/Nhập mã đơn hàng/)).toBeInTheDocument();
    });

    it("opens the loads list with a Refine-compatible search filter", async () => {
      const queryClient = createTestQueryClient();
      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <>
              <DashboardHeader />
              <SearchLocationProbe />
            </>
          </MemoryRouter>
        </QueryClientProvider>,
      );

      fireEvent.click(screen.getByRole("button", { name: "Tìm chuyến hàng, tài xế" }));
      fireEvent.change(await screen.findByPlaceholderText(/Nhập mã đơn hàng/), {
        target: { value: "  LD-42  " },
      });
      fireEvent.click(screen.getByRole("button", { name: "Tìm" }));

      const location = screen.getByTestId("search-location").textContent ?? "";
      const query = location.slice(location.indexOf("?"));
      expect(location).toContain("/loads?");
      expect(parseTableParams(query)).toMatchObject({
        parsedCurrent: 1,
        parsedFilters: [{ field: "search", operator: "contains", value: "LD-42" }],
      });
    });
  });

  describe("2. KpiStrip responsive cards", () => {
    const mockKpiItems: KpiItemProps[] = [
      { label: "Đang trên đường", value: 28, delta: { text: "+4", tone: "positive" } },
      { label: "Nguy cơ trễ", value: 3, delta: { text: "+2", tone: "negative" } },
      { label: "Đúng giờ (OTD)", value: 94, delta: { text: "+1.2%", tone: "positive" } },
      { label: "Đã giao hôm nay", value: 46 },
      { label: "Xe sẵn sàng", value: 14 },
      { label: "Ngoại lệ", value: 2 },
    ];

    it("renders all 6 KPI items across viewports", () => {
      const viewports = [375, 768, 1200];

      viewports.forEach((width) => {
        setViewport(width);
        const { unmount } = renderWithProviders(
          <KpiStrip items={mockKpiItems} />,
        );

        expect(screen.getByText("Đang trên đường")).toBeInTheDocument();
        expect(screen.getByText("Nguy cơ trễ")).toBeInTheDocument();
        expect(screen.getByText("Đúng giờ (OTD)")).toBeInTheDocument();

        unmount();
      });
    });
  });

  describe("4. OperationsBrief AI analysis", () => {
    it("renders AI brief summary, causes and proposed actions", () => {
      renderWithProviders(<OperationsBrief />);

      expect(screen.getByRole("region", { name: "Bản tin điều phối" })).toBeInTheDocument();
      expect(screen.getByText("NGUYÊN NHÂN · YẾU TỐ ĐÓNG GÓP")).toBeInTheDocument();
      expect(screen.getByText(/CẦN BẠN PHÊ DUYỆT/)).toBeInTheDocument();
    });
  });

  describe("5. FleetStatusCard instead of the network map", () => {
    const FleetLocationProbe = () => {
      const location = useLocation();
      return <div data-testid="fleet-location">{`${location.pathname}${location.search}`}</div>;
    };

    it("shows the four fleet counts and opens the tracking tab with the matching filter", () => {
      const trucks = [
        { id: "t1", number: "T1", status: "in_use", currentLocationLatitude: 10.7, currentLocationLongitude: 106.7 },
        { id: "t2", number: "T2", status: "available", currentLocationLatitude: 10.8, currentLocationLongitude: 106.8 },
      ] as unknown as React.ComponentProps<typeof FleetStatusCard>["trucks"];
      const shipments = [
        { id: "s1", number: 1, assignedTruckId: "t1", status: "in_transit", risk: "delayed" },
      ] as unknown as React.ComponentProps<typeof FleetStatusCard>["shipments"];
      renderWithProviders(
        <>
          <FleetStatusCard trucks={trucks} shipments={shipments} isLoading={false} onRetry={vi.fn()} />
          <FleetLocationProbe />
        </>,
      );

      expect(screen.getByText("Đội xe")).toBeInTheDocument();
      expect(screen.getByTestId("fleet-status-all")).toHaveTextContent("2");
      expect(screen.getByTestId("fleet-status-moving")).toHaveTextContent("1");
      expect(screen.getByTestId("fleet-status-risk")).toHaveTextContent("1");
      expect(screen.getByTestId("fleet-status-available")).toHaveTextContent("1");
      expect(screen.queryByTestId("maplibre-map")).not.toBeInTheDocument();

      fireEvent.click(screen.getByTestId("fleet-status-risk"));
      expect(screen.getByTestId("fleet-location")).toHaveTextContent("/tms/dispatch?tab=tracking&vehicleFilter=risk");
    });
  });

  describe("6. DispatchTimeline driver schedule blocks", () => {
    it("renders time axis and driver rows", () => {
      renderWithProviders(<DispatchTimeline drivers={[
        { driverId: "driver-1", driverName: "Nguyễn Văn Hùng", vehiclePlate: "TEST-001", blocks: [] },
        { driverId: "driver-2", driverName: "Trần Văn Nam", vehiclePlate: "TEST-002", blocks: [] },
      ]} />);

      expect(screen.getByRole("region", { name: "Biểu đồ điều phối tài xế" })).toBeInTheDocument();
      expect(screen.getByText("Nguyễn Văn Hùng")).toBeInTheDocument();
      expect(screen.getByText("Trần Văn Nam")).toBeInTheDocument();
    });
  });

  describe("7. OperationsDashboardView full assembly", () => {
    it("renders entire operations dashboard view in 12-column grid", () => {
      renderWithProviders(<OperationsDashboardView />);

      expect(screen.getByText("Mở AI Dispatch")).toBeInTheDocument();
      expect(screen.getByText(/Chuyến vận chuyển ưu tiên/)).toBeInTheDocument();
      expect(screen.getByText("Nguồn dữ liệu hiện tại chưa cung cấp thông tin chuyến để hiển thị.")).toBeInTheDocument();
      expect(screen.queryByText("LD-84920")).not.toBeInTheDocument();
      expect(screen.getByRole("region", { name: "Bản tin điều phối" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Vận hành Realtime" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Phân tích Kinh tế & Hiệu suất" })).toBeInTheDocument();
      expect(screen.getByText("7")).toBeInTheDocument();
      expect(screen.getByText("9")).toBeInTheDocument();
      expect(screen.getByText("8")).toBeInTheDocument();
      expect(screen.getByText("2")).toBeInTheDocument();
      expect(screen.getByText("Tính trên 24 đơn đã tải")).toBeInTheDocument();
      expect(screen.queryByText("28")).not.toBeInTheDocument();
      expect(screen.queryByText("46")).not.toBeInTheDocument();
      expect(screen.queryByText("14")).not.toBeInTheDocument();
    });

    it("keeps an Operations API 403 in error state and exposes recovery instead of zero/unavailable", () => {
      tmsLoadsState.data = undefined;
      tmsLoadsState.error = new ApiHttpError({ statusCode: 403, code: "FORBIDDEN", message: "Forbidden", requestId: "ops-forbidden" });
      renderWithProviders(<OperationsDashboardView />);

      const errored = document.querySelector(".ops-kpi-item--error");
      expect(errored).not.toBeNull();
      expect(errored).toHaveTextContent("Lỗi");
      expect(errored).not.toHaveTextContent("Dữ liệu nguồn chưa sẵn sàng");
      expect(errored).not.toHaveTextContent("—");
      fireEvent.click(screen.getAllByRole("button", { name: "Thử lại" })[0]);
      expect(tmsLoadsState.refetch).toHaveBeenCalledTimes(1);
      expect(dashboardDataState.refetchAll).toHaveBeenCalledTimes(1);
    });

    it("keeps Operations KPI values in loading while the requests are pending", () => {
      tmsLoadsState.data = undefined;
      tmsLoadsState.isLoading = true;
      dashboardDataState.otd = { data: undefined, isLoading: true, error: null };
      dashboardDataState.exceptions = { data: undefined, isLoading: true, error: null };

      renderWithProviders(<OperationsDashboardView />);

      expect(document.querySelectorAll(".ops-kpi-item--loading")).toHaveLength(4);
      expect(document.querySelectorAll(".ops-kpi-item--error")).toHaveLength(0);
      expect(document.querySelectorAll(".ops-kpi-item--unavailable")).toHaveLength(1);
    });

    it("shows confirmed zeros and marks when operational KPIs cover only part of the loads", () => {
      tmsLoadsState.data = {
        collection: { items: [], totalItems: 0, truncated: false },
        shipments: [],
        generatedAt: Date.now(),
      };
      const { unmount } = renderWithProviders(<OperationsDashboardView />);

      const inTransit = screen.getByText("Đang trên đường").closest(".ops-kpi-item");
      expect(inTransit).toHaveTextContent("0");
      expect(inTransit).not.toHaveTextContent("Chưa có dữ liệu được xác nhận");
      expect(screen.getByText("Tính trên 0 đơn đã tải")).toBeInTheDocument();
      unmount();

      tmsLoadsState.data = {
        collection: { items: [{}, {}], totalItems: 50, truncated: true },
        shipments: [],
        generatedAt: Date.now(),
      };
      renderWithProviders(<OperationsDashboardView />);
      expect(screen.getByText(/Chỉ tải được 2\/50 đơn/)).toBeInTheDocument();
    });

    it("counts economic load figures over the loaded sample when the collection is truncated", () => {
      const sample = tmsLoadsState.data!.shipments;
      tmsLoadsState.data = {
        collection: { items: sample, totalItems: 100, truncated: true },
        shipments: sample,
        generatedAt: Date.now(),
      };
      renderWithProviders(<OperationsDashboardView />);
      fireEvent.click(screen.getByRole("tab", { name: "Phân tích Kinh tế & Hiệu suất" }));

      // 24 loaded: 8 delivered, 7 in transit, 9 other; the 76 unloaded rows are not "other".
      expect(screen.getByText("24 lô")).toBeInTheDocument();
      expect(screen.getByText("8 đã giao")).toBeInTheDocument();
      expect(screen.getByText("7 đang vận chuyển")).toBeInTheDocument();
      expect(screen.getByText("9 chờ điều phối/khác")).toBeInTheDocument();
      expect(screen.getByTestId("economic-loads-scope")).toHaveTextContent("Chỉ tải được 24/100 đơn");
    });

    it("shows the exceptions KPI as unavailable, not loading, without the operations report grant", () => {
      dashboardDataState.exceptions = { data: undefined, isLoading: true, error: null, isForbidden: true } as typeof dashboardDataState.exceptions;
      renderWithProviders(<OperationsDashboardView />);

      const exceptions = screen.getByText("Ngoại lệ phát sinh").closest(".ops-kpi-item");
      expect(exceptions).toHaveClass("ops-kpi-item--unavailable");
    });

    it("localizes dashboard KPI labels and search controls", async () => {
      await act(async () => {
        await testI18n.changeLanguage("ja");
      });

      const { unmount } = renderWithProviders(<OperationsDashboardView />);
      expect(screen.getByText("輸送中")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "貨物とドライバーを検索" })).toBeInTheDocument();
      unmount();

      await act(async () => {
        await testI18n.changeLanguage("vi");
      });
    });
  });
});
