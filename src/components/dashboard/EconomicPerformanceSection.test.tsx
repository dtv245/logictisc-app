import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EconomicPerformanceSection } from "@/components/dashboard/EconomicPerformanceSection";
import type { useEconomicOverview } from "@/hooks/dashboard/useEconomicOverview";

type Overview = ReturnType<typeof useEconomicOverview>;

const ready = { isLoading: false, error: null, isForbidden: false };
const forbidden = { isLoading: false, error: null, isForbidden: true };
let overview: Overview;

vi.mock("@/hooks/dashboard/useEconomicOverview", () => ({
  useEconomicOverview: () => overview,
}));

vi.mock("@/hooks/useCurrentTenant", () => ({
  useCurrentTenant: () => ({ tenant: { tenantName: "Logistics Hub" } }),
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


const baseOverview = (): Overview => ({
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
  financial: ready,
  otd: ready,
  lanes: ready,
  ranking: ready,
});

describe("EconomicPerformanceSection", () => {
  beforeEach(() => {
    overview = baseOverview();
  });

  it("renders the backend corridors, drivers and live load counts", () => {
    overview.summary = { ...overview.summary, totalRevenue: 1_500_000_000, otdPercent: 92.5, onTimeLoads: 37, eligibleLoads: 40 };
    overview.corridors = [{ name: "Hà Nội ⇄ Hải Phòng", loadCount: 12, revenue: 300_000_000, marginPercent: 18.2, share: 1 }];
    overview.drivers = [
      { id: "d1", rank: 1, name: "Trần Thị Mai", initials: "TM", completedLoads: 9, totalMiles: 120, loadsPercent: 100, revenue: 200_000_000, onTimePercent: 100, score: 88.4, exceptionsCount: 0 },
    ];

    render(
      <MemoryRouter>
        <EconomicPerformanceSection loads={{ total: 58, delivered: 21, inTransit: 7, other: 30 }} />
      </MemoryRouter>,
    );

    expect(screen.getByText("Hà Nội ⇄ Hải Phòng")).toBeTruthy();
    expect(screen.getByText("12 lô hàng")).toBeTruthy();
    expect(screen.getByText("Trần Thị Mai")).toBeTruthy();
    expect(screen.getByText("88.4 / 100")).toBeTruthy();
    expect(screen.getByText("58 lô")).toBeTruthy();
    expect(screen.getByText("92.5% OTD")).toBeTruthy();
    expect(screen.getByText("37/40 lô đúng hạn")).toBeTruthy();
  });

  it("shows a no-permission notice instead of figures when financial reports are forbidden", () => {
    overview.financial = forbidden;
    overview.lanes = forbidden;
    overview.ranking = forbidden;

    render(
      <MemoryRouter>
        <EconomicPerformanceSection loads={{ total: null, delivered: null, inTransit: null, other: null }} />
      </MemoryRouter>,
    );

    expect(screen.getAllByText("Không có quyền xem").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Tài khoản của bạn không có quyền xem báo cáo này.")).toHaveLength(3);
    expect(screen.queryByText(/Nguyễn Công Thành/)).toBeNull();
    expect(screen.getByText("— lô")).toBeTruthy();
  });
});
