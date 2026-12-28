/** Một bảng lương kèm phần của từng tài xế. */
import { useCan, useCustom } from "@refinedev/core";

import { payrollApi, payrollKeys } from "@/api/payroll/payroll.api";
import { RAW_RESPONSE_META } from "@/constants/api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { ApiHttpError } from "@/lib/httpError";
import type { PayrollRun } from "@/types/payroll/payroll.dto";
import { isUuid } from "@/utils/validation/uuid";

export const usePayrollRun = (id: string | undefined) => {
  const { tenant } = useCurrentTenant();
  const access = useCan({ resource: "payroll", action: "PAYROLL_VIEW" });
  const canView = access.data?.can === true;
  const { data, error, isError, isFetching, isLoading, refetch } = useCustom<PayrollRun, ApiHttpError>({
    errorNotification: false,
    meta: RAW_RESPONSE_META,
    method: "get",
    queryOptions: {
      enabled: Boolean(tenant?.tenantKey && isUuid(id) && canView),
      queryKey: payrollKeys.run(tenant?.tenantKey, id ?? ""),
    },
    url: payrollApi.run(id ?? ""),
  });
  return {
    error,
    isError,
    isFetching,
    isForbidden: !access.isLoading && !canView,
    isLoading: access.isLoading || (canView && isLoading),
    refetch: () => void refetch(),
    run: data?.data,
  };
};
