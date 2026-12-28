/**
 * Các lần xếp xe trước đây, mới nhất trước. Danh sách của backend không kèm đơn và xe,
 * nên đọc thêm chi tiết từng lần trên trang đang xem.
 */
import { useMany } from "@refinedev/core";
import { useQueries, useQuery } from "@tanstack/react-query";

import { aiQueryKeys, fetchAiDispatchSession, fetchAiDispatchSessions } from "@/api/ai/ai.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { AiDispatchSession } from "@/types/ai/ai.types";
import type { Load } from "@/types/loads/load.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import { mainDecision } from "@/utils/tms-flow/dispatchHistory";

export const HISTORY_PAGE_SIZE = 10;

export interface DispatchHistoryRow {
  decisions: TmsAiSuggestion[];
  isDetailError: boolean;
  isDetailLoading: boolean;
  load?: Load;
  /** Đề xuất đại diện: cái đã duyệt, đang chờ, hoặc hạng 1. */
  main?: TmsAiSuggestion;
  session: AiDispatchSession;
}

export function useDispatchHistory(page: number) {
  const { tenant } = useCurrentTenant();
  const tenantKey = tenant?.tenantKey;
  const list = useQuery({
    queryKey: aiQueryKeys.sessions(tenantKey, page, HISTORY_PAGE_SIZE),
    queryFn: ({ signal }) => fetchAiDispatchSessions(page, HISTORY_PAGE_SIZE, signal),
    keepPreviousData: true,
    retry: false,
  });
  const sessions = list.data?.items ?? [];

  const details = useQueries({
    queries: sessions.map(({ id }) => ({
      queryKey: aiQueryKeys.session(tenantKey, id),
      queryFn: ({ signal }: { signal?: AbortSignal }) => fetchAiDispatchSession(id, signal),
      staleTime: 60_000,
      retry: false,
    })),
  });

  const loadIds = [
    ...new Set(details.flatMap(({ data }) => data?.decisions[0]?.loadId ?? [])),
  ];
  const loads = useMany<Load>({
    ids: loadIds,
    resource: "loads",
    errorNotification: false,
    queryOptions: { enabled: loadIds.length > 0, retry: false },
  });

  const rows = sessions.map<DispatchHistoryRow>((session, index) => {
    const detail = details[index];
    const decisions = detail?.data?.decisions ?? [];
    return {
      decisions,
      isDetailError: detail?.isError === true,
      isDetailLoading: detail?.isLoading !== false,
      load: loads.data?.data.find(({ id }) => id === decisions[0]?.loadId),
      main: mainDecision(decisions),
      session,
    };
  });

  return {
    error: list.error,
    isLoading: list.isLoading,
    refetch: () => void list.refetch(),
    refetching: list.isFetching,
    rows,
    total: list.data?.totalItems ?? 0,
  };
}
