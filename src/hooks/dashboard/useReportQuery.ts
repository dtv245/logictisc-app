import { useCustom, useList, type BaseRecord } from "@refinedev/core";

import { normalizeWidgetError } from "@/api/dashboard/dashboard.api";
import type { SupportedCurrency, WidgetAsyncState } from "@/types/dashboard/dashboard.types";

interface ReportQueryOptions {
  url: string;
  from: string;
  to: string;
  /** Financial reports are priced in a currency; operations reports are not. */
  currency?: SupportedCurrency;
  enabled: boolean;
  staleTime: number;
  /** Poll every N ms (false pauses); omit to never poll. Polling stops after an error. */
  poll?: number | false;
}

/** One dashboard report request over a date window. */
export function useReportQuery<T extends BaseRecord>({
  url,
  from,
  to,
  currency,
  enabled,
  staleTime,
  poll,
}: ReportQueryOptions) {
  return useCustom<T>({
    url,
    method: "get",
    config: {
      query: currency === undefined ? { from, to } : { from, to, currency },
    },
    queryOptions: {
      enabled,
      staleTime,
      keepPreviousData: true,
      refetchInterval:
        poll === undefined
          ? false
          : (_data, query) => (query?.state?.status === "error" ? false : poll),
    },
  });
}

/** Total count of a resource (one-row page), polled like the operations reports. */
export function useResourceCount(resource: string, poll: number | false) {
  return useList({
    resource,
    pagination: { current: 1, pageSize: 1 },
    queryOptions: {
      staleTime: 30_000,
      refetchInterval: (_data, query) =>
        query?.state?.status === "error" ? false : poll,
    },
  });
}

/** Packs a Refine query into the dashboard widget state; 403 becomes `isForbidden`. */
export const toWidgetState = <T>(query: {
  data?: { data: T } | null;
  isLoading: boolean;
  isFetching: boolean;
  error: unknown;
  refetch: () => void;
}): WidgetAsyncState<T> => {
  const error = query.error ? normalizeWidgetError(query.error) : null;
  return {
    data: query.data?.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error,
    isForbidden: error?.statusCode === 403,
    refetch: query.refetch,
  };
};
