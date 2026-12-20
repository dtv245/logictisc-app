import { useCan, useCustom } from "@refinedev/core";
import dayjs from "dayjs";
import { useMemo } from "react";

import { normalizeWidgetError } from "@/api/dashboard/dashboard.api";
import type {
  CostBreakdownReport,
  CustomerConcentrationReport,
  ExecutiveReportWorkbookData,
  ExecutiveSummaryReport,
  ReceivablesAgingReport,
} from "@/features/reports/types/executiveReport.types";

const ENDPOINTS = {
  executive: "/api/reports/executive-summary",
  costs: "/api/reports/costs/by-category",
  customers: "/api/reports/customers/concentration",
  receivables: "/api/reports/receivables/aging",
} as const;

const CURRENCY = "VND";

const toBlock = <T,>(query: {
  data?: { data: T } | null;
  error: unknown;
}) => ({
  data: query.data?.data ?? null,
  error: query.error ? normalizeWidgetError(query.error).message : null,
});

export function useExecutiveReportData(from: string, to: string) {
  const executiveAccess = useCan({ resource: "reports", action: "EXECUTIVE_VIEW" });
  const financialAccess = useCan({ resource: "reports", action: "FINANCIAL_VIEW" });
  const executiveEnabled = executiveAccess.data?.can === true;
  const financialEnabled = financialAccess.data?.can === true;

  const executive = useCustom<ExecutiveSummaryReport>({
    url: ENDPOINTS.executive,
    method: "get",
    config: { query: { from, to } },
    queryOptions: { enabled: executiveEnabled, staleTime: 60_000, retry: false },
  });
  const costs = useCustom<CostBreakdownReport>({
    url: ENDPOINTS.costs,
    method: "get",
    config: { query: { from, to, currency: CURRENCY } },
    queryOptions: { enabled: financialEnabled, staleTime: 60_000, retry: false },
  });
  const customers = useCustom<CustomerConcentrationReport>({
    url: ENDPOINTS.customers,
    method: "get",
    config: { query: { from, to, currency: CURRENCY, limit: 10 } },
    queryOptions: { enabled: financialEnabled, staleTime: 60_000, retry: false },
  });
  const receivables = useCustom<ReceivablesAgingReport>({
    url: ENDPOINTS.receivables,
    method: "get",
    config: { query: { asOf: dayjs(to).format("YYYY-MM-DD"), from, to, currency: CURRENCY } },
    queryOptions: { enabled: financialEnabled, staleTime: 60_000, retry: false },
  });

  const data = useMemo<ExecutiveReportWorkbookData>(() => ({
    companyName: "",
    from,
    to,
    exportedAt: dayjs().format("YYYY-MM-DD HH:mm:ss"),
    executive: toBlock(executive),
    revenue: financialEnabled
      ? toBlock(customers)
      : { data: null, error: financialAccess.isLoading ? "Đang kiểm tra quyền truy cập" : "Không có quyền xem báo cáo tài chính" },
    costs: financialEnabled
      ? toBlock(costs)
      : { data: null, error: financialAccess.isLoading ? "Đang kiểm tra quyền truy cập" : "Không có quyền xem báo cáo tài chính" },
    receivables: financialEnabled
      ? toBlock(receivables)
      : { data: null, error: financialAccess.isLoading ? "Đang kiểm tra quyền truy cập" : "Không có quyền xem báo cáo tài chính" },
  }), [from, to, executive.data, executive.error, customers.data, customers.error, costs.data, costs.error, receivables.data, receivables.error, financialEnabled, financialAccess.isLoading]);

  return {
    data,
    isLoading: executiveAccess.isLoading || financialAccess.isLoading || (executiveEnabled && executive.isLoading) ||
      (financialEnabled && (costs.isLoading || customers.isLoading || receivables.isLoading)),
    isFetching: executive.isFetching || costs.isFetching || customers.isFetching || receivables.isFetching,
    isForbidden: !executiveAccess.isLoading && !executiveEnabled,
    refetch: () => {
      void executive.refetch();
      if (financialEnabled) {
        void costs.refetch();
        void customers.refetch();
        void receivables.refetch();
      }
    },
  };
}
