import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { aiQueryKeys } from "@/api/ai/ai.api";
import {
  answerAiGap,
  checkLoadAiGaps,
  dismissAiGap,
  fetchLoadAiGaps,
} from "@/api/ai/aiGaps.api";
import type { AiGap, AiGapAnswerPayload, AiGapSummary } from "@/types/ai/ai.types";
import { useCurrentTenant } from "@/hooks/useCurrentTenant";

export interface UseLoadAiGapsOptions {
  loadId: string;
  enabled?: boolean;
}

/** Gap còn cần người xử lý; RESOLVED và DISMISSED đã đóng. */
const isActiveGap = (gap: AiGap): boolean => gap.status === "OPEN" || gap.status === "NEEDS_HUMAN";

/** BLOCKING trước WARNING, giữ thứ tự backend (mới nhất trước) trong cùng mức. */
const bySeverity = (a: AiGap, b: AiGap): number =>
  Number(b.severity === "BLOCKING") - Number(a.severity === "BLOCKING");

/**
 * Gap dữ liệu của một Load (GET /api/ai/gaps) và ba thao tác xử lý:
 * kiểm tra lại, bỏ qua, trả lời. Mọi thao tác thành công đều làm mới
 * cả trạng thái điều phối AI, vì `blockingGapsCount` quyết định Load có bị chặn hay không.
 */
export function useLoadAiGaps({ loadId, enabled = true }: UseLoadAiGapsOptions) {
  const { tenant } = useCurrentTenant();
  const queryClient = useQueryClient();
  const tenantKey = tenant?.tenantKey;
  const queryKey = aiQueryKeys.gaps(tenantKey, loadId);

  const query = useQuery<AiGapSummary>({
    queryKey,
    queryFn: ({ signal }) => fetchLoadAiGaps(loadId, signal),
    enabled: Boolean(loadId && enabled),
    staleTime: 15 * 1000,
  });

  const refreshAfterChange = async () => {
    await Promise.all([
      queryClient.invalidateQueries(queryKey),
      queryClient.invalidateQueries(aiQueryKeys.loadDispatch(tenantKey, loadId)),
      queryClient.invalidateQueries(aiQueryKeys.overview(tenantKey, [loadId])),
    ]);
  };

  const checkMutation = useMutation({
    mutationFn: () => checkLoadAiGaps([loadId]),
    onSuccess: refreshAfterChange,
  });

  const dismissMutation = useMutation({
    mutationFn: ({ gapId, reason }: { gapId: string; reason: string }) => dismissAiGap(gapId, reason),
    onSuccess: refreshAfterChange,
  });

  const answerMutation = useMutation({
    mutationFn: ({ gapId, payload }: { gapId: string; payload: AiGapAnswerPayload }) =>
      answerAiGap(gapId, payload),
    onSuccess: refreshAfterChange,
  });

  const activeGaps = useMemo(
    () => (query.data?.gaps ?? []).filter(isActiveGap).sort(bySeverity),
    [query.data?.gaps],
  );

  return {
    summary: query.data,
    activeGaps,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    checkGaps: checkMutation.mutateAsync,
    isChecking: checkMutation.isLoading,
    dismissGap: dismissMutation.mutateAsync,
    isDismissing: dismissMutation.isLoading,
    answerGap: answerMutation.mutateAsync,
    isAnswering: answerMutation.isLoading,
  };
}
