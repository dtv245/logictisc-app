import { describe, expect, it } from "vitest";
import { buildMonthlyTrendPoint } from "@/utils/dashboard/monthlyTrend";

const month = { monthKey: "2026-11", label: "Thg 11" };

describe("buildMonthlyTrendPoint — BIZ-03 / TEST-05", () => {
  it("tính lợi nhuận khi chi phí có đủ", () => {
    const point = buildMonthlyTrendPoint(month, { totalRevenue: 1000, knownOperatingCost: 600, knownOperatingCostAvailability: "AVAILABLE" }, "VND");
    expect(point).toMatchObject({ revenue: 1000, cost: 600, profit: 400, marginPercent: 40, isAvailable: true });
  });

  it.each(["PARTIAL", "UNAVAILABLE", "NOT_APPLICABLE"] as const)(
    "chi phí %s: lợi nhuận và biên lãi là null, không bằng doanh thu",
    (availability) => {
      const point = buildMonthlyTrendPoint(month, { totalRevenue: 1000, knownOperatingCostAvailability: availability, knownOperatingCostAvailabilityReason: "Thiếu chi phí" }, "VND");
      expect(point).toMatchObject({ cost: null, profit: null, marginPercent: null, isAvailable: false, reason: "Thiếu chi phí" });
    },
  );

  it("chưa có dữ liệu tháng: không hiện lợi nhuận", () => {
    const point = buildMonthlyTrendPoint(month, undefined, "VND");
    expect(point).toMatchObject({ revenue: 0, profit: null, marginPercent: null, isAvailable: false });
  });
});
