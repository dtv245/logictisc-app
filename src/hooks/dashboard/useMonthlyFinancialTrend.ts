import { useDataProvider } from "@refinedev/core";
import { useQueries } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useMemo } from "react";

import { DASHBOARD_ENDPOINTS, normalizeWidgetError } from "@/api/dashboard/dashboard.api";
import type {
  MonthlyFinancialSummary,
  MonthlyTrendPoint,
  SupportedCurrency,
} from "@/types/dashboard/dashboard.types";
import { useCurrentTenant } from "@/hooks/useCurrentTenant";
import { buildMonthlyTrendPoint } from "@/utils/dashboard/monthlyTrend";

interface UseMonthlyFinancialTrendOptions {
  /** Inclusive date window used to select monthly summaries. */
  from?: string;
  to: string;
  currency: SupportedCurrency;
  enabled: boolean;
}

/** Six monthly financial summaries fetched in parallel, as chart points. */
export function useMonthlyFinancialTrend({ from, to, currency, enabled }: UseMonthlyFinancialTrendOptions) {
  const dataProvider = useDataProvider();
  // Cache theo tenant: số liệu tài chính của tenant này không được hiện cho tenant khác.
  const tenantKey = useCurrentTenant().tenant?.tenantKey ?? "anonymous";

  const last6Months = useMemo(() => {
    const target = dayjs(to);
    const first = dayjs(from ?? dayjs(to).subtract(5, "month").format("YYYY-MM-DD")).startOf("month");
    const months = [];
    for (let m = first; !m.isAfter(target, "month"); m = m.add(1, "month")) {
      months.push({
        year: m.year(),
        month: m.month() + 1,
        monthKey: m.format("YYYY-MM"),
        label: m.format("MM/YYYY"),
      });
    }
    return months;
  }, [from, to]);

  const queries = useQueries({
    queries: last6Months.map((m) => ({
      queryKey: ["dashboard", tenantKey, "financials", "monthly", m.year, m.month, currency],
      queryFn: async (): Promise<MonthlyFinancialSummary | undefined> => {
        const provider = dataProvider();
        if (!provider?.custom) return undefined;
        const res = await provider.custom<MonthlyFinancialSummary>({
          url: DASHBOARD_ENDPOINTS.monthlyFinancials,
          method: "get",
          query: { year: m.year, month: m.month, currency },
        });
        return res.data;
      },
      enabled,
      staleTime: 5 * 60_000,
      refetchInterval: false as const,
      retry: false,
    })),
  });

  const points: MonthlyTrendPoint[] = useMemo(
    () =>
      last6Months.map((m, index) =>
        buildMonthlyTrendPoint(m, queries[index]?.data as MonthlyFinancialSummary | undefined, currency),
      ),
    [last6Months, queries, currency],
  );

  const refetch = () => queries.forEach((q) => void q.refetch());

  return {
    points,
    isLoading: queries.some((q) => q.isLoading),
    isFetching: queries.some((q) => q.isFetching),
    // Only an error when every month failed; partial data still draws a chart.
    error:
      queries.some((q) => q.isError) && queries.every((q) => !q.data)
        ? normalizeWidgetError(queries.find((q) => q.error)?.error)
        : null,
    refetch,
  };
}
