import { describe, expect, it } from "vitest";
import dayjs from "dayjs";

import type { DriverRankingReport, MonthlyTrendPoint } from "@/types/dashboard/dashboard.types";
import {
  buildEconomicSeries,
  driverInitials,
  summarizeEconomicSeries,
  toCorridorRows,
  toDriverRows,
} from "@/utils/dashboard/economicOverview";

const point = (label: string, revenue: number, cost: number | null): MonthlyTrendPoint => ({
  monthKey: label,
  label,
  revenue,
  cost,
  profit: cost === null ? null : revenue - cost,
  marginPercent: null,
  currency: "VND",
  isAvailable: cost !== null,
});

describe("economicOverview", () => {
  it("builds monthly rows with month-over-month growth and OTD only where loads were due", () => {
    const series = buildEconomicSeries(
      [point("10/2026", 100, 60), point("11/2026", 150, 90), point("12/2026", 0, null)],
      [{ onTimeLoads: 9, totalEligibleLoads: 10, otdPercentage: 90 }, undefined, { totalEligibleLoads: 0, otdPercentage: 0 }],
    );

    expect(series.map((row) => row.growthRate)).toEqual([null, 50, -100]);
    expect(series.map((row) => row.otdPercent)).toEqual([90, null, null]);
    expect(series[2]?.operatingCost).toBeNull();
    expect(series[2]?.netProfit).toBeNull();
  });

  it("summarizes revenue, and leaves profit unknown when any month's cost is unknown", () => {
    const known = summarizeEconomicSeries(
      buildEconomicSeries(
        [point("a", 100, 60), point("b", 300, 200)],
        [{ onTimeLoads: 3, totalEligibleLoads: 4 }, { onTimeLoads: 5, totalEligibleLoads: 6 }],
      ),
    );
    expect(known).toMatchObject({ totalRevenue: 400, totalCost: 260, netProfit: 140, marginPercent: 35, growthRate: 200, otdPercent: 80 });

    const partial = summarizeEconomicSeries(buildEconomicSeries([point("a", 100, 60), point("b", 50, null)], []));
    expect(partial.totalRevenue).toBe(150);
    expect(partial.netProfit).toBeNull();
    expect(partial.marginPercent).toBeNull();
    expect(partial.otdPercent).toBeNull();
  });

  it("marks the in-progress month and does not calculate a partial-month -100% growth", () => {
    const monthKey = dayjs().format("YYYY-MM");
    const rows = buildEconomicSeries(
      [
        { ...point("previous", 100, 60), monthKey: dayjs().subtract(1, "month").format("YYYY-MM") },
        { ...point("current", 0, null), monthKey },
      ],
      [],
    );
    expect(rows[1]?.growthRate).toBeNull();
    expect(rows[1]?.label).toContain("Đang cập nhật");
  });

  it("reports the latest completed month's growth while the current month is in progress", () => {
    const monthKey = (offset: number) => dayjs().subtract(offset, "month").format("YYYY-MM");
    const summary = summarizeEconomicSeries(
      buildEconomicSeries(
        [
          { ...point("m-2", 100, 60), monthKey: monthKey(2) },
          { ...point("m-1", 125, 80), monthKey: monthKey(1) },
          { ...point("current", 10, null), monthKey: monthKey(0) },
        ],
        [],
      ),
    );
    expect(summary.growthRate).toBe(25);
  });

  it("has no growth when the latest completed month has no comparison month", () => {
    const summary = summarizeEconomicSeries(
      buildEconomicSeries(
        [
          { ...point("m-1", 125, 80), monthKey: dayjs().subtract(1, "month").format("YYYY-MM") },
          { ...point("current", 10, null), monthKey: dayjs().format("YYYY-MM") },
        ],
        [],
      ),
    );
    expect(summary.growthRate).toBeNull();
  });

  it("ranks corridors by revenue in one currency and drops empty lanes", () => {
    const rows = toCorridorRows(
      [
        { originState: "HCM", destinationState: "Đồng Nai", currency: "VND", loadCount: 4, totalRevenue: 50, totalCost: 0, averageMarginPercent: 12.34 },
        { originState: "Hà Nội", destinationState: "Hải Phòng", currency: "VND", loadCount: 8, totalRevenue: 200 },
        { originState: "X", destinationState: "Y", currency: "USD", loadCount: 1, totalRevenue: 999 },
        { originState: "", destinationState: "Z", currency: "VND", loadCount: 0, totalRevenue: 0 },
      ],
      "VND",
    );

    expect(rows.map((row) => row.name)).toEqual(["Hà Nội ⇄ Hải Phòng", "HCM ⇄ Đồng Nai"]);
    expect(rows[0]).toMatchObject({ loadCount: 8, revenue: 200, marginPercent: null, share: 1 });
    expect(rows[1]).toMatchObject({ marginPercent: 12.3, share: 0.25 });
    // A malformed body (e.g. a paged wrapper) must not crash the dashboard.
    expect(toCorridorRows({ items: [] } as never, "VND")).toEqual([]);
  });

  it("maps the driver ranking report and derives initials from the name", () => {
    const report = {
      period: { from: "2026-07-01", to: "2026-12-18" },
      currency: "VND",
      sortBy: "score",
      weights: { onTimeWeight: 0.4, productivityWeight: 0.3, revenueWeight: 0.3 },
      isMock: false,
      drivers: [
        { driverId: "d1", driverName: "Nguyễn Văn An", rank: 1, score: 91.26, completedLoads: 10, totalMiles: 0, onTimePercent: 95.55, revenue: 1000, driverPay: 0, revenuePerMile: 0, exceptionsCount: 1 },
        { driverId: "d2", driverName: "Bình", rank: 2, score: 80, completedLoads: 4, totalMiles: 0, onTimePercent: 100, revenue: 500, driverPay: 0, revenuePerMile: 0, exceptionsCount: 0 },
      ],
    } satisfies DriverRankingReport;

    expect(toDriverRows(report)).toEqual([
      { id: "d1", rank: 1, name: "Nguyễn Văn An", initials: "NA", completedLoads: 10, totalMiles: 0, loadsPercent: 100, revenue: 1000, onTimePercent: 95.6, score: 91.3, exceptionsCount: 1 },
      { id: "d2", rank: 2, name: "Bình", initials: "B", completedLoads: 4, totalMiles: 0, loadsPercent: 40, revenue: 500, onTimePercent: 100, score: 80, exceptionsCount: 0 },
    ]);
    expect(toDriverRows(undefined)).toEqual([]);
    expect(toDriverRows({ ...report, drivers: {} as never })).toEqual([]);
    expect(driverInitials("   ")).toBe("?");
  });
});
