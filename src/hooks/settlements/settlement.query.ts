/** Settlement list/lookup/calculation queries through the existing Refine transport. */
import { useCan, useCustom, useCustomMutation, useInvalidate, useNotification } from "@refinedev/core";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import type { ApiError } from "@/types/api.types";
import type {
  CalculateSettlementPayload,
  CreatePayPeriodPayload,
  DriverSettlementView,
  PayPeriodView,
  SettlementFilterParams,
} from "@/types/settlements/settlement.dto";
import { SETTLEMENT_ENDPOINTS } from "@/api/settlements/settlement.api";
import { settlementKeys } from "@/api/settlements/settlement.keys";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import { isUuid } from "@/utils/validation/uuid";
import { useQueryClient } from "@tanstack/react-query";

/** Số dòng tối đa backend trả trong một lần gọi. */
const MAX_ROWS = 100;

export interface UseSettlementsReturn {
  settlements: DriverSettlementView[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: ApiError | null;
  refetch: () => void;
}

export const useSettlements = (
  filters?: SettlementFilterParams,
  { enabled = true }: { enabled?: boolean } = {},
): UseSettlementsReturn => {
  const { tenant } = useCurrentTenant();
  const access = useCan({ resource: "settlements", action: "SETTLEMENT_VIEW" });
  const queryParams: Record<string, string> = { pageSize: String(MAX_ROWS) };
  if (filters?.payPeriodId) queryParams.payPeriodId = filters.payPeriodId;
  if (filters?.driverId) queryParams.driverId = filters.driverId;
  if (filters?.status) queryParams.status = filters.status;
  if (filters?.settlementType) queryParams.settlementType = filters.settlementType;

  const { data, isLoading, isFetching, isError, error, refetch } = useCustom<
    DriverSettlementView[],
    ApiError,
    Record<string, string>
  >({
    url: SETTLEMENT_ENDPOINTS.list,
    errorNotification: false,
    queryOptions: {
      queryKey: settlementKeys.list(tenant?.tenantKey, filters),
      enabled: enabled && Boolean(tenant?.tenantKey && access.data?.can),
      keepPreviousData: true,
      staleTime: 30_000,
    },
    method: "get",
    config: {
      query: queryParams,
    },
  });

  return {
    settlements: Array.isArray(data?.data) ? data.data : [],
    isLoading,
    isFetching,
    isError,
    error: error ?? null,
    refetch,
  };
};

export interface UsePayPeriodsReturn {
  payPeriods: PayPeriodView[];
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

export const usePayPeriods = (): UsePayPeriodsReturn => {
  const { tenant } = useCurrentTenant();
  const access = useCan({ resource: "settlements", action: "SETTLEMENT_VIEW" });
  const { data, isLoading, isError, refetch } = useCustom<
    PayPeriodView[],
    ApiError
  >({
    url: SETTLEMENT_ENDPOINTS.payPeriods,
    config: { query: { pageSize: MAX_ROWS } },
    errorNotification: false,
    queryOptions: { queryKey: settlementKeys.periods(tenant?.tenantKey), enabled: Boolean(tenant?.tenantKey && access.data?.can), staleTime: 30_000 },
    method: "get",
  });

  return {
    payPeriods: Array.isArray(data?.data) ? data.data : [],
    isLoading,
    isError,
    refetch,
  };
};

/** Mở một kỳ lương mới rồi tải lại danh sách kỳ. Lỗi ném ra để hộp thoại hiện tại chỗ. */
export const useCreatePayPeriod = () => {
  const queryClient = useQueryClient();
  const { tenant } = useCurrentTenant();
  const { isLoading, mutateAsync } = useCustomMutation<PayPeriodView, ApiError>();
  const createPayPeriod = async (values: CreatePayPeriodPayload): Promise<PayPeriodView> => {
    const { data } = await mutateAsync({
      errorNotification: false,
      method: "post",
      successNotification: false,
      url: SETTLEMENT_ENDPOINTS.payPeriods,
      values,
    });
    await queryClient.invalidateQueries({ queryKey: settlementKeys.periods(tenant?.tenantKey) });
    return data;
  };
  return { createPayPeriod, isCreating: isLoading };
};

export interface UseCalculateSettlementReturn {
  /** Trả `null` khi không được gửi; lỗi của máy chủ ném ra để hộp thoại hiện tại chỗ. */
  calculateSettlement: (
    payload: CalculateSettlementPayload
  ) => Promise<DriverSettlementView | null>;
  isCalculating: boolean;
}

export const useCalculateSettlement = (): UseCalculateSettlementReturn => {
  const { t } = useTranslation();
  const { open } = useNotification();
  const invalidate = useInvalidate();
  const queryClient = useQueryClient();
  const { tenant } = useCurrentTenant();
  const access = useCan({ resource: "settlements", action: "SETTLEMENT_CALCULATE" });
  const tenantKey = tenant?.tenantKey;
  const canCalculate = access.data?.can;
  // Ref closes the same-render gap before React can disable the submit button.
  const flight = useRef(false);
  const [isCalculating, setIsCalculating] = useState(false);

  const { mutateAsync: mutateCustom } = useCustomMutation<
    DriverSettlementView,
    ApiError
  >();

  const calculateSettlement = useCallback(
    async (
      payload: CalculateSettlementPayload
    ): Promise<DriverSettlementView | null> => {
      if (flight.current || !tenantKey || canCalculate !== true) return null;
      flight.current = true;
      setIsCalculating(true);
      try {
        const response = await mutateCustom({
          url: SETTLEMENT_ENDPOINTS.calculate,
          method: "post",
          values: payload,
          errorNotification: false,
          successNotification: false,
        });

        open?.({
          type: "success",
          message: t(
            "settlements.calculateSuccess",
            "Settlement calculated successfully"
          ),
        });

        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["settlements", tenantKey, "list"], refetchType: "active" }),
          invalidate({ invalidates: ["list"], resource: "settlements" }),
        ]);

        return response.data;
      } finally {
        flight.current = false;
        setIsCalculating(false);
      }
    },
    [mutateCustom, open, queryClient, invalidate, tenantKey, canCalculate, t]
  );

  return {
    calculateSettlement,
    isCalculating,
  };
};

/** Một quyết toán kèm các dòng của nó. */
export const useSettlement = (id: string | undefined) => {
  const { tenant } = useCurrentTenant();
  const access = useCan({ resource: "settlements", action: "SETTLEMENT_VIEW" });
  const canView = access.data?.can === true;
  const { data, error, isError, isFetching, isLoading, refetch } = useCustom<DriverSettlementView, ApiError>({
    errorNotification: false,
    method: "get",
    queryOptions: {
      enabled: Boolean(tenant?.tenantKey && isUuid(id) && canView),
      queryKey: settlementKeys.detail(tenant?.tenantKey, id ?? ""),
    },
    url: SETTLEMENT_ENDPOINTS.get(id ?? ""),
  });
  return {
    error,
    isError,
    isFetching,
    isForbidden: !access.isLoading && !canView,
    isLoading: access.isLoading || (canView && isLoading),
    refetch: () => void refetch(),
    settlement: data?.data,
  };
};
