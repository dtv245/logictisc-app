/** Kỳ báo cáo và cách đọc số liệu báo cáo. Số nào backend không có thì là `null`, không coi là 0. */
import dayjs from "dayjs";

import type { CustomerConcentrationReport, DriverRankingItem, MetricDto } from "@/types/dashboard/executiveReport.types";
import type { LaneProfitabilityReport, MonthlyFinancialSummary, OtdReport } from "@/types/handoff.generated";
import { provinceName } from "@/utils/formatters/provinceName";
import { milesToKm } from "@/utils/loads/loadUnits";

/** Mọi số tiền trên màn là đồng Việt Nam. */
export const REPORT_CURRENCY = "VND";
const TREND_MONTHS = 6;
const DATE = "YYYY-MM-DD";

export type ReportPeriod = { from: string; to: string };

export interface TrendMonth {
  from: string;
  key: string;
  month: number;
  to: string;
  year: number;
}

/** Từ đầu tháng tới hôm nay, và đúng những ngày đó của tháng trước. */
export const monthToDate = (now: number): { current: ReportPeriod; previous: ReportPeriod } => {
  const today = dayjs(now);
  const lastMonth = today.subtract(1, "month");
  return {
    current: { from: today.startOf("month").format(DATE), to: today.format(DATE) },
    previous: { from: lastMonth.startOf("month").format(DATE), to: lastMonth.format(DATE) },
  };
};

/** Sáu tháng gần nhất, tháng này chỉ tính tới hôm nay. */
export const trendMonths = (now: number): TrendMonth[] => {
  const today = dayjs(now);
  return Array.from({ length: TREND_MONTHS }, (_, index) => {
    const month = today.subtract(TREND_MONTHS - 1 - index, "month");
    const end = month.endOf("month");
    return {
      from: month.startOf("month").format(DATE),
      key: month.format("YYYY-MM"),
      month: month.month() + 1,
      to: (end.isAfter(today) ? today : end).format(DATE),
      year: month.year(),
    };
  });
};

export const metricValue = (metric?: MetricDto | null): number | null =>
  metric && (metric.availability === "AVAILABLE" || metric.availability === "PARTIAL") ? (metric.value ?? null) : null;

const round1 = (value: number): number => Math.round(value * 10) / 10;

export const percentChange = (current: number | null, previous: number | null): number | null =>
  current === null || previous === null || previous <= 0 ? null : round1(((current - previous) / previous) * 100);

/** Tỷ lệ đúng hẹn; chưa có đơn nào đủ điều kiện thì không có tỷ lệ. */
export const onTimePercent = (report?: OtdReport): number | null =>
  report?.totalEligibleLoads ? round1(((report.onTimeLoads ?? 0) / report.totalEligibleLoads) * 100) : null;

/** Lãi gộp trên chi phí đã duyệt; chưa ghi chi phí nào thì không kết luận là lãi trọn doanh thu. */
export const grossProfit = (
  revenue: number | null,
  cost: number | null,
): { amount: number; percent: number } | null =>
  revenue === null || !cost || revenue <= 0
    ? null
    : { amount: revenue - cost, percent: round1(((revenue - cost) / revenue) * 100) };

export interface TrendPoint {
  cost: number | null;
  key: string;
  month: number;
  onTime: number | null;
  revenue: number | null;
}

export const trendPoints = (
  months: readonly TrendMonth[],
  financials: readonly (MonthlyFinancialSummary | undefined)[],
  onTime: readonly (OtdReport | undefined)[],
): TrendPoint[] =>
  months.map(({ key, month }, index) => ({
    cost: financials[index]?.approvedExpenses ?? null,
    key,
    month,
    onTime: onTimePercent(onTime[index]),
    revenue: financials[index]?.totalRevenue ?? null,
  }));

export interface ShareRow {
  id: string;
  /** Để trống khi là phần gộp của các khách còn lại. */
  name: string | null;
  percent: number;
  value: number;
}

/** Khách nhiều doanh thu nhất, phần còn lại gộp vào một dòng để tổng khớp với doanh thu. */
export const customerShares = (report: CustomerConcentrationReport | undefined, limit: number): ShareRow[] => {
  const total = metricValue(report?.totalRevenue) ?? 0;
  if (total <= 0) return [];
  const rows = (report?.rows ?? []).flatMap((row) => {
    const value = metricValue(row.revenue);
    return value && value > 0 ? [{ id: row.customerId ?? "", name: row.customerName ?? "", value }] : [];
  });
  const top = rows.slice(0, limit);
  const rest = total - top.reduce((sum, { value }) => sum + value, 0);
  const all = rest > 0.5 ? [...top, { id: "rest", name: null, value: rest }] : top;
  return all.map((row) => ({ ...row, percent: Math.round((row.value / total) * 100) }));
};

export interface LaneRow {
  destination: string | null;
  key: string;
  km: number | null;
  loadCount: number;
  margin: number | null;
  origin: string | null;
  profit: number | null;
  revenue: number;
}

/** Tuyến lãi nhiều nhất trước; tuyến chưa có chi phí đứng sau vì chưa biết lãi bao nhiêu. */
export const profitableLanes = (lanes: readonly LaneProfitabilityReport[] | undefined, limit: number): LaneRow[] =>
  (Array.isArray(lanes) ? lanes : [])
    .filter((lane: LaneProfitabilityReport) =>
      (lane.currency ?? REPORT_CURRENCY) === REPORT_CURRENCY && (lane.loadCount ?? 0) > 0 && (lane.totalRevenue ?? 0) > 0)
    .map((lane: LaneProfitabilityReport): LaneRow => {
      const revenue = lane.totalRevenue ?? 0;
      const result = grossProfit(revenue, lane.totalCost ?? null);
      const loadCount = lane.loadCount ?? 0;
      return {
        destination: provinceName(lane.destinationState),
        key: `${lane.originState}-${lane.destinationState}`,
        km: lane.totalMiles ? Math.round(milesToKm(lane.totalMiles / loadCount)) : null,
        loadCount,
        margin: result?.percent ?? null,
        origin: provinceName(lane.originState),
        profit: result?.amount ?? null,
        revenue,
      };
    })
    .sort((left, right) =>
      Number(left.profit === null) - Number(right.profit === null)
      || (right.profit ?? right.revenue) - (left.profit ?? left.revenue))
    .slice(0, limit);

export const driverKm = ({ totalMiles }: DriverRankingItem): number => Math.round(milesToKm(totalMiles));
