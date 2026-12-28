/** Mọi báo cáo của tab Kinh doanh. Báo cáo nào hỏng thì chỉ thẻ của báo cáo đó báo lỗi. */
import { useQueries, useQuery } from "@tanstack/react-query";

import { fetchReport, type ReportName, type ReportParams } from "@/api/dashboard/dashboard.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { CardState } from "@/types/dashboard/overview.types";
import type {
  CostBreakdownReport,
  CustomerConcentrationReport,
  DriverRankingReport,
  ExecutiveSummaryReport,
  ReceivablesAgingReport,
} from "@/types/dashboard/executiveReport.types";
import type {
  DeliveryDelayReport,
  LaneProfitabilityReport,
  MonthlyFinancialSummary,
  OtdReport,
  TransitTimeReport,
} from "@/types/handoff.generated";
import { monthToDate, REPORT_CURRENCY, trendMonths, trendPoints, type TrendPoint } from "@/utils/dashboard/reports";

const STALE_MS = 5 * 60_000;
const RANKED_CUSTOMERS = 10;
const RANKED_DRIVERS = 5;

const reportQuery = <T,>(tenantKey: string | undefined, name: ReportName, params: ReportParams) => ({
  queryFn: ({ signal }: { signal?: AbortSignal }) => fetchReport<T>(name, params, signal),
  // Kèm công ty để số liệu tài chính của công ty này không hiện cho công ty khác.
  queryKey: ["reports", tenantKey ?? "tenant", name, params],
  retry: false,
  staleTime: STALE_MS,
});

type Report<T> = CardState & { data?: T };

const useReport = <T,>(name: ReportName, params: ReportParams): Report<T> => {
  const { tenant } = useCurrentTenant();
  const query = useQuery(reportQuery<T>(tenant?.tenantKey, name, params));
  return {
    data: query.data,
    error: query.data === undefined ? query.error : undefined,
    isLoading: query.isLoading,
    refetch: () => void query.refetch(),
  };
};

/** Doanh thu, chi phí và tỷ lệ đúng hẹn của sáu tháng. Tháng nào hỏng thì tháng đó để trống. */
const useMonthlyTrend = (now: number): { financial: CardState; onTime: CardState; points: TrendPoint[] } => {
  const { tenant } = useCurrentTenant();
  const months = trendMonths(now);
  const financials = useQueries({
    queries: months.map(({ month, year }) =>
      reportQuery<MonthlyFinancialSummary>(tenant?.tenantKey, "monthly", { currency: REPORT_CURRENCY, month, year })),
  });
  const onTime = useQueries({
    queries: months.map(({ from, to }) => reportQuery<OtdReport>(tenant?.tenantKey, "onTime", { from, to })),
  });

  const stateOf = (queries: readonly (typeof financials)[number][] | readonly (typeof onTime)[number][]): CardState => ({
    error: queries.every(({ data }) => data === undefined) ? queries.find(({ error }) => error)?.error : undefined,
    isLoading: queries.some(({ isLoading }) => isLoading),
    refetch: () => queries.forEach((query) => void query.refetch()),
  });

  return {
    financial: stateOf(financials),
    onTime: stateOf(onTime),
    points: trendPoints(months, financials.map(({ data }) => data), onTime.map(({ data }) => data)),
  };
};

export const useBusinessReports = (now: number) => {
  const { current, previous } = monthToDate(now);
  const money = { currency: REPORT_CURRENCY };
  return {
    aging: useReport<ReceivablesAgingReport>("aging", { ...current, ...money, asOf: current.to }),
    costs: useReport<CostBreakdownReport>("costs", { ...current, ...money }),
    costsBefore: useReport<CostBreakdownReport>("costs", { ...previous, ...money }),
    customers: useReport<CustomerConcentrationReport>("customers", { ...current, ...money, limit: RANKED_CUSTOMERS }),
    customersBefore: useReport<CustomerConcentrationReport>("customers", { ...previous, ...money, limit: RANKED_CUSTOMERS }),
    delays: useReport<DeliveryDelayReport>("delays", current),
    drivers: useReport<DriverRankingReport>("drivers", { ...current, ...money, limit: RANKED_DRIVERS, sortBy: "score" }),
    executive: useReport<ExecutiveSummaryReport>("executive", current),
    executiveBefore: useReport<ExecutiveSummaryReport>("executive", previous),
    lanes: useReport<LaneProfitabilityReport[]>("lanes", {}),
    onTime: useReport<OtdReport>("onTime", current),
    onTimeBefore: useReport<OtdReport>("onTime", previous),
    period: current,
    transit: useReport<TransitTimeReport>("transit", current),
    trend: useMonthlyTrend(now),
  };
};

export type BusinessReports = ReturnType<typeof useBusinessReports>;
