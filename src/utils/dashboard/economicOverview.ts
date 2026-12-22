/**
 * Turns the backend report responses behind the dashboard economic overview
 * into rows the section can draw. Nothing here invents a value: a metric the
 * backend did not return stays `null` and the UI shows it as unavailable.
 */
import type { DriverRankingReport, MonthlyTrendPoint } from "@/types/dashboard/dashboard.types";
import type { LaneProfitabilityReport, OtdReport } from "@/types/handoff.generated";
import dayjs from "dayjs";

export interface EconomicPeriodRow {
  monthKey?: string;
  label: string;
  revenue: number;
  /** Null when the backend could not reconcile the month's operating cost. */
  operatingCost: number | null;
  netProfit: number | null;
  otdPercent: number | null;
  onTimeLoads: number;
  eligibleLoads: number;
  /** Revenue change against the previous month, in percent. */
  growthRate: number | null;
  hasData?: boolean;
}

export interface EconomicSummary {
  totalRevenue: number;
  totalCost: number | null;
  netProfit: number | null;
  marginPercent: number | null;
  growthRate: number | null;
  otdPercent: number | null;
  onTimeLoads: number;
  eligibleLoads: number;
}

export interface CorridorRow {
  name: string;
  loadCount: number;
  revenue: number;
  marginPercent: number | null;
  /** Revenue relative to the top corridor, 0..1. */
  share: number;
}

export interface DriverRow {
  id: string;
  rank: number;
  name: string;
  initials: string;
  completedLoads: number;
  totalMiles: number;
  /** Completed loads relative to the busiest listed driver, 0..100. */
  loadsPercent: number;
  revenue: number;
  onTimePercent: number;
  score: number;
  exceptionsCount: number;
}

const round1 = (value: number) => Math.round(value * 10) / 10;

const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const percentChange = (current: number, previous: number): number | null =>
  previous > 0 ? round1(((current - previous) / previous) * 100) : null;

export function buildEconomicSeries(
  points: MonthlyTrendPoint[],
  otdReports: Array<OtdReport | undefined>,
): EconomicPeriodRow[] {
  return points.map((point, index) => {
    const otd = otdReports[index];
    const eligibleLoads = otd?.totalEligibleLoads ?? 0;
    const previous = index > 0 ? points[index - 1] : undefined;
    return {
      monthKey: point.monthKey,
      label: point.monthKey === dayjs().format("YYYY-MM") ? `${point.label} (Đang cập nhật)` : point.label,
      revenue: point.revenue,
      operatingCost: point.cost,
      netProfit: point.profit,
      otdPercent: eligibleLoads > 0 && finite(otd?.otdPercentage) ? round1(otd.otdPercentage) : null,
      onTimeLoads: otd?.onTimeLoads ?? 0,
      eligibleLoads,
      growthRate: previous && point.monthKey !== dayjs().format("YYYY-MM") ? percentChange(point.revenue, previous.revenue) : null,
      hasData: point.hasData,
    };
  });
}

/**
 * Growth of the latest completed month over the month before it. The
 * in-progress month never has a growth rate (a partial month would read as a
 * drop), so it is skipped; an older month is never used in its place, since
 * the caption names the latest completed month.
 */
const latestCompletedGrowth = (series: EconomicPeriodRow[]): number | null => {
  const currentMonthKey = dayjs().format("YYYY-MM");
  const completed = series.filter((row) => row.monthKey !== currentMonthKey);
  return completed[completed.length - 1]?.growthRate ?? null;
};

export function summarizeEconomicSeries(series: EconomicPeriodRow[]): EconomicSummary {
  const totalRevenue = series.reduce((sum, row) => sum + row.revenue, 0);
  const costKnown = series.length > 0 && series.every((row) => row.operatingCost !== null);
  const totalCost = costKnown ? series.reduce((sum, row) => sum + (row.operatingCost ?? 0), 0) : null;
  const netProfit = totalCost === null ? null : totalRevenue - totalCost;
  const onTimeLoads = series.reduce((sum, row) => sum + row.onTimeLoads, 0);
  const eligibleLoads = series.reduce((sum, row) => sum + row.eligibleLoads, 0);
  return {
    totalRevenue,
    totalCost,
    netProfit,
    marginPercent: netProfit !== null && totalRevenue > 0 ? round1((netProfit / totalRevenue) * 100) : null,
    growthRate: latestCompletedGrowth(series),
    otdPercent: eligibleLoads > 0 ? round1((onTimeLoads / eligibleLoads) * 100) : null,
    onTimeLoads,
    eligibleLoads,
  };
}

const laneEnd = (state: string | undefined) => state?.trim() || "Không rõ";

/** Top corridors by revenue, in one currency so amounts are never mixed. */
export function toCorridorRows(
  lanes: LaneProfitabilityReport[] | undefined,
  currency: string,
  limit = 6,
): CorridorRow[] {
  // The response is untrusted JSON: anything but an array means "no lanes".
  const top = (Array.isArray(lanes) ? lanes : [])
    .filter((lane) => (lane.currency ?? currency).toUpperCase() === currency.toUpperCase())
    .filter((lane) => (lane.loadCount ?? 0) > 0)
    .sort((a, b) => (b.totalRevenue ?? 0) - (a.totalRevenue ?? 0))
    .slice(0, limit);
  const maxRevenue = top[0]?.totalRevenue ?? 0;
  return top.map((lane) => ({
    name: `${laneEnd(lane.originState)} ⇄ ${laneEnd(lane.destinationState)}`,
    loadCount: lane.loadCount ?? 0,
    revenue: lane.totalRevenue ?? 0,
    marginPercent: finite(lane.totalCost) && finite(lane.averageMarginPercent)
      ? round1(lane.averageMarginPercent)
      : null,
    share: maxRevenue > 0 ? (lane.totalRevenue ?? 0) / maxRevenue : 0,
  }));
}

export function driverInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

export function toDriverRows(report: DriverRankingReport | undefined): DriverRow[] {
  const drivers = Array.isArray(report?.drivers) ? report.drivers : [];
  const maxLoads = Math.max(0, ...drivers.map((driver) => driver.completedLoads));
  return drivers.map((driver) => ({
    id: driver.driverId,
    rank: driver.rank,
    name: driver.driverName,
    initials: driverInitials(driver.driverName),
    completedLoads: driver.completedLoads,
    totalMiles: driver.totalMiles,
    loadsPercent: maxLoads > 0 ? Math.round((driver.completedLoads / maxLoads) * 100) : 0,
    revenue: driver.revenue,
    onTimePercent: round1(driver.onTimePercent),
    score: round1(driver.score),
    exceptionsCount: driver.exceptionsCount,
  }));
}
