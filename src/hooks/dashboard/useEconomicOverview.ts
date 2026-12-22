import { useCan, useCustom, useDataProvider } from "@refinedev/core";
import { useQueries } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useMemo } from "react";

import { DASHBOARD_ENDPOINTS, normalizeWidgetError } from "@/api/dashboard/dashboard.api";
import { useMonthlyFinancialTrend } from "@/hooks/dashboard/useMonthlyFinancialTrend";
import { useCurrentTenant } from "@/hooks/useCurrentTenant";
import type { DriverRankingReport, WidgetError } from "@/types/dashboard/dashboard.types";
import type { LaneProfitabilityReport, OtdReport } from "@/types/handoff.generated";
import {
  buildEconomicSeries,
  summarizeEconomicSeries,
  toCorridorRows,
  toDriverRows,
} from "@/utils/dashboard/economicOverview";

/** Amounts are VND only (owner decision 2026-12-17). */
export const ECONOMIC_CURRENCY = "VND";
const TREND_MONTHS = 6;
const TOP_LIMIT = 6;
const STALE_MS = 5 * 60_000;
export type EconomicPeriodPreset = "30d" | "3m" | "6m" | "ytd";

export interface EconomicBlockState {
  isLoading: boolean;
  error: WidgetError | null;
  isForbidden: boolean;
}

const blockState = (
  access: { pending: boolean; allowed: boolean },
  isLoading: boolean,
  error: unknown,
): EconomicBlockState => {
  const normalized = error ? normalizeWidgetError(error) : null;
  return {
    // A query that is disabled still reports isLoading in TanStack Query v4.
    isLoading: access.pending || (access.allowed && isLoading),
    error: normalized,
    isForbidden: (!access.pending && !access.allowed) || normalized?.statusCode === 403,
  };
};

/**
 * Real data for the dashboard economic overview: the last six months of
 * revenue/cost (`/reports/financials/monthly`), on-time delivery per month,
 * profitability by lane and the driver ranking. Financial reports are gated by
 * `reports:FINANCIAL_VIEW`, on-time delivery by `reports:OPERATIONS_VIEW`.
 */
export function useEconomicOverview(preset: EconomicPeriodPreset = "6m") {
  const dataProvider = useDataProvider();
  // Mọi query key đều kèm tenant để cache không lẫn số liệu giữa các tenant.
  const tenantKey = useCurrentTenant().tenant?.tenantKey ?? "anonymous";
  const financialAccess = useCan({ resource: "reports", action: "FINANCIAL_VIEW" });
  const operationsAccess = useCan({ resource: "reports", action: "OPERATIONS_VIEW" });
  const canFinancial = financialAccess.data?.can === true;
  const canOperations = operationsAccess.data?.can === true;

  const range = useMemo(() => {
    const today = dayjs();
    const from = preset === "30d"
      ? today.subtract(29, "day")
      : preset === "3m"
        ? today.subtract(2, "month").startOf("month")
        : preset === "ytd"
          ? today.startOf("year")
          : today.subtract(TREND_MONTHS - 1, "month").startOf("month");
    const months = [];
    for (let month = from.startOf("month"); !month.isAfter(today, "month"); month = month.add(1, "month")) {
      const end = month.endOf("month");
      months.push({
        from: month.isSame(from, "month") ? from.format("YYYY-MM-DD") : month.startOf("month").format("YYYY-MM-DD"),
        to: (end.isAfter(today) ? today : end).format("YYYY-MM-DD"),
      });
    }
    return { from: from.format("YYYY-MM-DD"), to: today.format("YYYY-MM-DD"), months };
  }, [preset]);

  const trend = useMonthlyFinancialTrend({ from: range.from, to: range.to, currency: ECONOMIC_CURRENCY, enabled: canFinancial });

  const otdQueries = useQueries({
    queries: range.months.map((month) => ({
      queryKey: ["dashboard", tenantKey, "economic", "otd", month.from, month.to],
      queryFn: async (): Promise<OtdReport | undefined> => {
        const provider = dataProvider();
        if (!provider?.custom) return undefined;
        const res = await provider.custom<OtdReport>({
          url: DASHBOARD_ENDPOINTS.onTimeDelivery,
          method: "get",
          query: { from: month.from, to: month.to },
        });
        return res.data;
      },
      enabled: canOperations,
      staleTime: STALE_MS,
      retry: false,
    })),
  });

  const lanesQuery = useCustom<LaneProfitabilityReport[]>({
    url: DASHBOARD_ENDPOINTS.profitabilityByLane,
    method: "get",
    queryOptions: {
      queryKey: ["dashboard", tenantKey, "economic", "lanes"],
      enabled: canFinancial,
      staleTime: STALE_MS,
      retry: false,
    },
  });

  const rankingQuery = useCustom<DriverRankingReport>({
    url: DASHBOARD_ENDPOINTS.driverRanking,
    method: "get",
    config: {
      query: { from: range.from, to: range.to, currency: ECONOMIC_CURRENCY, sortBy: "score", limit: TOP_LIMIT },
    },
    queryOptions: {
      queryKey: ["dashboard", tenantKey, "economic", "ranking", range.from, range.to, TOP_LIMIT],
      enabled: canFinancial,
      staleTime: STALE_MS,
      retry: false,
    },
  });

  // useQueries returns a new array every render (no `combine` in v4), so the
  // six-row series is simply rebuilt; it is cheap.
  const series = buildEconomicSeries(trend.points, otdQueries.map((query) => query.data));
  const summary = summarizeEconomicSeries(series);
  const corridors = useMemo(
    () => toCorridorRows(lanesQuery.data?.data, ECONOMIC_CURRENCY, TOP_LIMIT),
    [lanesQuery.data?.data],
  );
  const ranking = rankingQuery.data?.data;
  const drivers = useMemo(() => toDriverRows(ranking), [ranking]);

  const otdError = otdQueries.every((query) => !query.data) ? otdQueries.find((query) => query.error)?.error : null;
  const financialGate = { pending: financialAccess.isLoading, allowed: canFinancial };
  const operationsGate = { pending: operationsAccess.isLoading, allowed: canOperations };

  return {
    period: { from: range.from, to: range.to },
    preset,
    series,
    summary,
    corridors,
    drivers,
    driversAreSample: ranking?.isMock === true,
    financial: blockState(financialGate, trend.isLoading, trend.error),
    otd: blockState(operationsGate, otdQueries.some((query) => query.isLoading), otdError),
    lanes: blockState(financialGate, lanesQuery.isLoading, lanesQuery.error),
    ranking: blockState(financialGate, rankingQuery.isLoading, rankingQuery.error),
  };
}
