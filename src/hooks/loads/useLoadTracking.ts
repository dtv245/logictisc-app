/** ETA và sự cố (exceptions) của một Load. */
import { useCustom, useCustomMutation } from "@refinedev/core";
import { useCallback, useState } from "react";

import { LOAD_TRACKING_ENDPOINTS } from "@/api/trips/tripPlanning.api";
import type { ApiError } from "@/types/api.types";
import type { CreateLoadExceptionRequest, LoadEtaView, LoadExceptionView } from "@/types/loads/loadTracking.types";

export function useLoadEta(loadId: string, { enabled = true }: { enabled?: boolean } = {}) {
  const active = enabled && Boolean(loadId);
  const query = useCustom<LoadEtaView, ApiError>({
    url: LOAD_TRACKING_ENDPOINTS.eta(loadId),
    method: "get",
    queryOptions: { enabled: active, retry: false, staleTime: 60_000 },
    errorNotification: false,
  });
  return {
    data: query.data?.data,
    isLoading: active && query.isLoading,
    isError: query.isError,
    error: query.error ?? null,
    refetch: () => void query.refetch(),
  };
}

export type LoadExceptionFilter = "ALL" | "OPEN" | "RESOLVED";

export function useLoadExceptions(loadId: string, filter: LoadExceptionFilter = "ALL") {
  const query = useCustom<LoadExceptionView[], ApiError>({
    url: LOAD_TRACKING_ENDPOINTS.exceptions(loadId),
    method: "get",
    config: filter === "ALL" ? undefined : { query: { status: filter } },
    queryOptions: { enabled: Boolean(loadId), retry: false },
    errorNotification: false,
  });
  const { mutateAsync } = useCustomMutation<LoadExceptionView, ApiError>();
  const [isSaving, setIsSaving] = useState(false);

  const save = useCallback(
    async (url: string, values: object) => {
      setIsSaving(true);
      try {
        const result = await mutateAsync({ url, method: "post", values, successNotification: false, errorNotification: false });
        await query.refetch();
        return result.data;
      } finally {
        setIsSaving(false);
      }
    },
    [mutateAsync, query],
  );

  return {
    items: query.data?.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error ?? null,
    refetch: () => void query.refetch(),
    isSaving,
    report: (body: CreateLoadExceptionRequest) => save(LOAD_TRACKING_ENDPOINTS.exceptions(loadId), body),
    resolve: (exceptionId: string, resolution: string) =>
      save(LOAD_TRACKING_ENDPOINTS.resolveException(loadId, exceptionId), { resolution }),
  };
}
