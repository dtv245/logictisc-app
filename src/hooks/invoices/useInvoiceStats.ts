/** Số đầu trang của màn Hóa đơn: khách đang nợ, quá hạn và số bản nháp. */
import { useCan, useList } from "@refinedev/core";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";

import { fetchReport } from "@/api/dashboard/dashboard.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { ApiError } from "@/types/api.types";
import type { ReceivablesAgingReport } from "@/types/dashboard/executiveReport.types";
import type { Invoice } from "@/types/invoices/invoice.types";
import { REPORT_CURRENCY } from "@/utils/dashboard/reports";

export const useReceivablesAging = () => {
  const { tenant } = useCurrentTenant();
  const canView = useCan({ action: "FINANCIAL_VIEW", resource: "reports" }).data?.can === true;
  const asOf = dayjs().format("YYYY-MM-DD");
  const query = useQuery({
    enabled: canView,
    queryFn: ({ signal }) => fetchReport<ReceivablesAgingReport>("aging", { asOf, currency: REPORT_CURRENCY }, signal),
    // Kèm công ty để số liệu tài chính của công ty này không hiện cho công ty khác.
    queryKey: ["receivables-aging", tenant?.tenantKey, asOf],
    retry: false,
  });
  return {
    canView,
    error: query.data ? null : query.error,
    isLoading: canView && query.isLoading,
    refetch: () => void query.refetch(),
    report: query.data,
  };
};

export const useDraftInvoiceCount = () => {
  const query = useList<Invoice, ApiError>({
    errorNotification: false,
    filters: [{ field: "status", operator: "eq", value: "DRAFT" }],
    pagination: { current: 1, pageSize: 1 },
    queryOptions: { retry: false },
    resource: "invoices",
  });
  return {
    count: query.data?.total ?? 0,
    error: query.error,
    isLoading: query.isLoading,
    refetch: () => void query.refetch(),
  };
};
