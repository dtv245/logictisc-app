import { describe, expect, it } from "vitest";

import type { CustomerConcentrationReport, MetricDto } from "@/types/dashboard/executiveReport.types";
import type { LaneProfitabilityReport } from "@/types/handoff.generated";
import {
  customerShares,
  grossProfit,
  metricValue,
  monthToDate,
  onTimePercent,
  percentChange,
  profitableLanes,
  trendMonths,
  trendPoints,
} from "@/utils/dashboard/reports";

const metric = (value: number): MetricDto => ({ availability: "AVAILABLE", value });

describe("kỳ báo cáo", () => {
  it("so tháng này với đúng những ngày đó của tháng trước", () => {
    expect(monthToDate(new Date(2026, 11, 24).getTime())).toEqual({
      current: { from: "2026-12-01", to: "2026-12-24" }, previous: { from: "2026-11-01", to: "2026-11-24" },
    });
    // Tháng 2 không có ngày 31.
    expect(monthToDate(new Date(2026, 2, 31).getTime()).previous).toEqual({ from: "2026-02-01", to: "2026-02-28" });
  });

  it("lấy sáu tháng, qua cả năm trước, tháng này chỉ tới hôm nay", () => {
    const months = trendMonths(new Date(2026, 1, 10).getTime());
    expect(months.map(({ key }) => key)).toEqual(["2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02"]);
    expect(months[4]).toMatchObject({ from: "2026-01-01", month: 1, to: "2026-01-31", year: 2026 });
    expect(months[5].to).toBe("2026-02-10");
  });
});

describe("số liệu", () => {
  it("số backend chưa có thì để trống chứ không coi là 0", () => {
    expect(metricValue({ availability: "PARTIAL", value: 5 })).toBe(5);
    expect(metricValue({ availability: "UNAVAILABLE", value: 0 })).toBeNull();
    expect(metricValue(undefined)).toBeNull();
  });

  it("không tính tăng giảm khi tháng trước chưa có số", () => {
    expect(percentChange(486, 432)).toBe(12.5);
    expect(percentChange(80, 100)).toBe(-20);
    expect(percentChange(486, 0)).toBeNull();
    expect(percentChange(null, 432)).toBeNull();
  });

  it("chưa ghi chi phí thì không kết luận là lãi trọn doanh thu", () => {
    expect(grossProfit(1000, 800)).toEqual({ amount: 200, percent: 20 });
    expect(grossProfit(1000, 1100)).toEqual({ amount: -100, percent: -10 });
    expect(grossProfit(1000, 0)).toBeNull();
    expect(grossProfit(0, 100)).toBeNull();
  });

  it("chưa có đơn đủ điều kiện thì không có tỷ lệ đúng hẹn", () => {
    expect(onTimePercent({ onTimeLoads: 8, totalEligibleLoads: 9 })).toBe(88.9);
    expect(onTimePercent({ onTimeLoads: 0, totalEligibleLoads: 0 })).toBeNull();
  });

  it("tháng không tải được để trống, các tháng khác vẫn có số", () => {
    const [first, second] = trendMonths(new Date(2026, 11, 24).getTime());
    expect(trendPoints([first, second], [undefined, { approvedExpenses: 5, totalRevenue: 9 }], [{ onTimeLoads: 1, totalEligibleLoads: 2 }])).toEqual([
      { cost: null, key: "2026-07", month: 7, onTime: 50, revenue: null }, { cost: 5, key: "2026-08", month: 8, onTime: null, revenue: 9 },
    ]);
  });
});

describe("customerShares", () => {
  const report = {
    rows: [["a", 60], ["b", 25], ["c", 10], ["d", 0]].map(([customerId, value]) => ({ customerId, customerName: `Khách ${customerId}`, revenue: metric(Number(value)) })),
    totalRevenue: metric(100),
  } as CustomerConcentrationReport;

  it("gộp các khách còn lại để tổng khớp với doanh thu", () => {
    expect(customerShares(report, 2)).toEqual([
      { id: "a", name: "Khách a", percent: 60, value: 60 }, { id: "b", name: "Khách b", percent: 25, value: 25 }, { id: "rest", name: null, percent: 15, value: 15 },
    ]);
    expect(customerShares({ ...report, totalRevenue: metric(95) }, 5).map(({ id }) => id)).toEqual(["a", "b", "c"]);
    expect(customerShares(undefined, 2)).toEqual([]);
  });
});

describe("profitableLanes", () => {
  const lane = (originState: string, totalRevenue: number, totalCost: number | null, extra: object = {}) =>
    ({ currency: "VND", destinationState: "Cần Thơ", loadCount: 2, originState, totalCost, totalMiles: 200, totalRevenue, ...extra }) as LaneProfitabilityReport;

  it("tuyến lãi nhiều đứng trước, tuyến chưa có chi phí đứng sau và không ghi lãi", () => {
    const rows = profitableLanes(
      [lane("A", 100, null), lane("B", 50, 45), lane("C", 60, 30), lane("D", 0, 10), lane("E", 900, 1, { currency: "USD" })], 5,
    );
    expect(rows.map(({ margin, origin, profit }) => [origin, profit, margin])).toEqual([["C", 30, 50], ["B", 5, 10], ["A", null, null]]);
    expect(rows[0].km).toBe(161);
  });

  it("chịu được câu trả lời không phải danh sách", () => {
    expect(profitableLanes({} as never, 5)).toEqual([]);
    expect(profitableLanes(undefined, 5)).toEqual([]);
  });
});
