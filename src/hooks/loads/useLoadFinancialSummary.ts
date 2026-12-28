/** Báo cáo tiền của một đơn; không có quyền xem lợi nhuận thì không gọi API. */
import { useCan, useCustom } from "@refinedev/core";

import { financialQueryKeys, PROFITABILITY_ENDPOINTS } from "@/api/profitability/profitability.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { ApiHttpError } from "@/lib/httpError";
import type { LoadProfitabilityReportDto } from "@/types/profitability/profitability.dto";

export const useLoadFinancialSummary = (loadId: string) => {
  const { tenant } = useCurrentTenant();
  const canView = useCan({ resource: "profitability", action: "PROFITABILITY_VIEW" }).data?.can === true;
  const query = useCustom<LoadProfitabilityReportDto, ApiHttpError>({
    url: PROFITABILITY_ENDPOINTS.summary(loadId),
    method: "get",
    errorNotification: false,
    queryOptions: {
      enabled: Boolean(tenant?.tenantKey && loadId && canView),
      queryKey: financialQueryKeys.summary(tenant?.tenantKey, loadId),
    },
  });
  return { canView, query, report: query.data?.data };
};
