import { useCan } from "@refinedev/core";
import { useMemo } from "react";

import type {
  DashboardFilters,
  DeliveryDelayReport,
  ExceptionSummaryReport,
  ExpenseSummaryReport,
  FuelReport,
  KnownOperatingCpmReport,
  LaneProfitabilityReport,
  MaintenanceSummaryReport,
  OtdReport,
  TransitTimeReport,
  TruckProfitabilityReport,
} from "@/types/dashboard/dashboard.types";
import { computeReportDateWindows, DASHBOARD_ENDPOINTS } from "@/api/dashboard/dashboard.api";
import { useMonthlyFinancialTrend } from "@/hooks/dashboard/useMonthlyFinancialTrend";
import { toWidgetState, useReportQuery, useResourceCount } from "@/hooks/dashboard/useReportQuery";
import { useDocumentVisible } from "@/hooks/useDocumentVisible";

export interface UseDashboardDataOptions {
  enableFinancials?: boolean;
}

const FINANCIAL_STALE_MS = 5 * 60_000;
const OPERATIONS_STALE_MS = 30_000;
const PREVIOUS_PERIOD_STALE_MS = 10 * 60_000;
const OPERATIONS_POLL_MS = 60_000;

export function useDashboardData(
  filters: DashboardFilters,
  options: UseDashboardDataOptions = {},
) {
  const { enableFinancials = true } = options;

  // `/api/reports/operations/**` is readable by ADMIN, ACCOUNTANT, DISPATCHER,
  // PAYROLL and PAYROLL_MANAGER (BE-034). `loads:list` is NOT that grant: the
  // TMS route happens to be gated by loads:list today, but the report queries
  // must check the report permission so a future loads-only role cannot issue a
  // predictable 403 (and never gets a zero-filled KPI instead of "forbidden").
  const reportsAccess = useCan({ resource: "reports", action: "OPERATIONS_VIEW" });
  const canReadOperationsReports = reportsAccess.data?.can === true;
  const operationsAccess = { pending: reportsAccess.isLoading, allowed: canReadOperationsReports };

  // Polling pauses while the tab is hidden.
  const opsPollInterval: number | false = useDocumentVisible() ? OPERATIONS_POLL_MS : false;

  // Current and previous (comparison) windows, serialized for ISO-8601.
  const dateWindows = useMemo(
    () => computeReportDateWindows(filters.from, filters.to),
    [filters.from, filters.to],
  );
  const current = dateWindows.current;
  const previous = dateWindows.previous;
  const { currency } = filters;

  const hasCurrent = Boolean(current.from && current.to);
  const hasPrevious = Boolean(filters.comparePrevious && previous.from && previous.to);
  const financialsOn = enableFinancials && hasCurrent;
  const previousFinancialsOn = enableFinancials && hasPrevious;
  const operationsOn = canReadOperationsReports && hasCurrent;

  const financial = { ...current, currency, enabled: financialsOn, staleTime: FINANCIAL_STALE_MS };
  const previousFinancial = { ...previous, currency, enabled: previousFinancialsOn, staleTime: PREVIOUS_PERIOD_STALE_MS };
  const operations = { ...current, enabled: operationsOn, staleTime: OPERATIONS_STALE_MS, poll: opsPollInterval };

  // ==================== FINANCIAL ====================
  const monthlyTrend = useMonthlyFinancialTrend({ to: current.to, currency, enabled: financialsOn });
  const expensesQuery = useReportQuery<ExpenseSummaryReport>({ url: DASHBOARD_ENDPOINTS.expenses, ...financial });
  const prevExpensesQuery = useReportQuery<ExpenseSummaryReport>({ url: DASHBOARD_ENDPOINTS.expenses, ...previousFinancial });
  const operatingCpmQuery = useReportQuery<KnownOperatingCpmReport>({ url: DASHBOARD_ENDPOINTS.operatingCpm, ...financial });
  const prevOperatingCpmQuery = useReportQuery<KnownOperatingCpmReport>({ url: DASHBOARD_ENDPOINTS.operatingCpm, ...previousFinancial });
  const fuelQuery = useReportQuery<FuelReport>({ url: DASHBOARD_ENDPOINTS.fuel, ...financial });
  const maintenanceQuery = useReportQuery<MaintenanceSummaryReport>({ url: DASHBOARD_ENDPOINTS.maintenance, ...financial });

  // ==================== OPERATIONS ====================
  const otdQuery = useReportQuery<OtdReport>({ url: DASHBOARD_ENDPOINTS.onTimeDelivery, ...operations });
  const prevOtdQuery = useReportQuery<OtdReport>({
    url: DASHBOARD_ENDPOINTS.onTimeDelivery,
    ...previous,
    enabled: canReadOperationsReports && hasPrevious,
    staleTime: PREVIOUS_PERIOD_STALE_MS,
  });
  const delaysQuery = useReportQuery<DeliveryDelayReport>({ url: DASHBOARD_ENDPOINTS.delays, ...operations });
  const transitTimeQuery = useReportQuery<TransitTimeReport>({ url: DASHBOARD_ENDPOINTS.transitTime, ...operations });
  const exceptionsQuery = useReportQuery<ExceptionSummaryReport>({ url: DASHBOARD_ENDPOINTS.exceptions, ...operations });

  // ==================== PROFITABILITY (top/bottom lanes and trucks) ====================
  const laneProfitabilityQuery = useReportQuery<LaneProfitabilityReport[]>({ url: DASHBOARD_ENDPOINTS.profitabilityByLane, ...financial });
  const truckProfitabilityQuery = useReportQuery<TruckProfitabilityReport[]>({ url: DASHBOARD_ENDPOINTS.profitabilityByTruck, ...financial });

  // ==================== STATUS COUNTS ====================
  const loadsCountQuery = useResourceCount("loads", opsPollInterval);
  const tripsCountQuery = useResourceCount("trips", opsPollInterval);
  const trucksCountQuery = useResourceCount("trucks", opsPollInterval);

  const refetchCounts = () => {
    void loadsCountQuery.refetch();
    void tripsCountQuery.refetch();
    void trucksCountQuery.refetch();
  };

  // Refetch only queries this caller enabled: financial endpoint groups stay
  // untouched when the screen was mounted with enableFinancials=false.
  const refetchAll = () => {
    if (enableFinancials) {
      monthlyTrend.refetch();
      void expensesQuery.refetch();
      void prevExpensesQuery.refetch();
      void operatingCpmQuery.refetch();
      void prevOperatingCpmQuery.refetch();
      void fuelQuery.refetch();
      void maintenanceQuery.refetch();
      void laneProfitabilityQuery.refetch();
      void truckProfitabilityQuery.refetch();
    }
    if (canReadOperationsReports) {
      void otdQuery.refetch();
      void prevOtdQuery.refetch();
      void delaysQuery.refetch();
      void transitTimeQuery.refetch();
      void exceptionsQuery.refetch();
    }
    refetchCounts();
  };

  return {
    dateWindows,
    monthlyTrend,
    expenses: toWidgetState(expensesQuery),
    prevExpenses: toWidgetState(prevExpensesQuery),
    operatingCpm: toWidgetState(operatingCpmQuery),
    prevOperatingCpm: toWidgetState(prevOperatingCpmQuery),
    fuel: toWidgetState(fuelQuery),
    maintenance: toWidgetState(maintenanceQuery),
    otd: toWidgetState(otdQuery, operationsAccess),
    prevOtd: toWidgetState(prevOtdQuery, operationsAccess),
    delays: toWidgetState(delaysQuery, operationsAccess),
    transitTime: toWidgetState(transitTimeQuery, operationsAccess),
    exceptions: toWidgetState(exceptionsQuery, operationsAccess),
    laneProfitability: toWidgetState(laneProfitabilityQuery),
    truckProfitability: toWidgetState(truckProfitabilityQuery),
    counts: {
      totalLoads: loadsCountQuery.data?.total ?? 0,
      totalTrips: tripsCountQuery.data?.total ?? 0,
      totalTrucks: trucksCountQuery.data?.total ?? 0,
      isLoading:
        loadsCountQuery.isLoading ||
        tripsCountQuery.isLoading ||
        trucksCountQuery.isLoading,
      refetch: refetchCounts,
    },
    refetchAll,
  };
}
