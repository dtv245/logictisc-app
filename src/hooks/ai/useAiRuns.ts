/** Nhật ký các lần AI chạy, mới nhất trước, kèm số đơn của từng lần trên trang đang xem. */
import { useMany } from "@refinedev/core";
import { useQuery } from "@tanstack/react-query";

import { aiQueryKeys, fetchAiRuns } from "@/api/ai/ai.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { AiRunFilter } from "@/types/ai/aiSettings.types";
import type { Load } from "@/types/loads/load.types";

export const useAiRuns = (filter: AiRunFilter) => {
  const { tenant } = useCurrentTenant();
  const list = useQuery({
    keepPreviousData: true,
    queryFn: ({ signal }) => fetchAiRuns(filter, signal),
    queryKey: aiQueryKeys.runs(tenant?.tenantKey, filter),
    retry: false,
  });
  const loadIds = [...new Set((list.data?.items ?? []).flatMap(({ loadId }) => loadId ?? []))];
  const loads = useMany<Load>({
    errorNotification: false,
    ids: loadIds,
    queryOptions: { enabled: loadIds.length > 0, retry: false },
    resource: "loads",
  });
  return { list, loadNumbers: new Map((loads.data?.data ?? []).map(({ id, number }) => [id, number])) };
};
