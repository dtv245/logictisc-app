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

/** Permission gate of a report query, as `useCan` reports it. */
export interface ReportAccess {
  pending: boolean;
  allowed: boolean;
}

/**
 * Packs a Refine query into the dashboard widget state; 403 becomes `isForbidden`.
 *
 * A disabled query still reports `isLoading: true` in TanStack Query v4, so
 * loading is read from `isInitialLoading` (loading AND fetching) when the query
 * provides it. With `access`, a pending permission check is loading and a
 * missing grant is forbidden, never an endless skeleton.
 */
export const toWidgetState = <T>(
  query: {
    data?: { data: T } | null;
    isLoading: boolean;
    isInitialLoading?: boolean;
    isFetching: boolean;
    error: unknown;
    refetch: () => void;
  },
  access?: ReportAccess,
): WidgetAsyncState<T> => {
  const error = query.error ? normalizeWidgetError(query.error) : null;
  const queryLoading = query.isInitialLoading ?? query.isLoading;
  const denied = access !== undefined && !access.pending && !access.allowed;
  return {
    data: query.data?.data,
    isLoading: access === undefined ? queryLoading : access.pending || (access.allowed && queryLoading),
    isFetching: query.isFetching,
    error,
    isForbidden: denied || error?.statusCode === 403,
    refetch: query.refetch,
  };
};
