/**
 * Dựng một điểm xu hướng tài chính theo tháng (BIZ-03).
 * Khi backend chưa có đủ chi phí vận hành, lợi nhuận và biên lãi là `null`
 * ("Chưa đủ dữ liệu"), không được coi chi phí bằng 0 (sẽ ra biên lãi 100%).
 */
import type { MonthlyTrendPoint } from "@/types/dashboard/dashboard.types";
import type { MonthlyFinancialSummary } from "@/types/handoff.generated";
import { calculateProfit } from "@/utils/dashboard/calculations";

export function buildMonthlyTrendPoint(
  month: { monthKey: string; label: string },
  data: MonthlyFinancialSummary | undefined,
  currency: string,
): MonthlyTrendPoint {
  const revenue = data?.totalRevenue ?? 0;
  const isAvailable =
    data?.knownOperatingCostAvailability === "AVAILABLE" ||
    (Boolean(data) && !data?.knownOperatingCostAvailability);
  const cost = isAvailable ? (data?.knownOperatingCost ?? 0) : null;
  const { profit, marginPercent } =
    cost === null ? { profit: null, marginPercent: null } : calculateProfit(revenue, cost);

  return {
    monthKey: month.monthKey,
    label: month.label,
    revenue,
    cost,
    profit,
    marginPercent,
    currency,
    isAvailable,
    hasData: Boolean(data),
    reason: data?.knownOperatingCostAvailabilityReason,
  };
}
