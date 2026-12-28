/** Đề xuất xe của đơn đang chọn: xe, hồ sơ tài xế, điều kiện, và ba lệnh xếp lại, duyệt, từ chối. */
import { useCan, useMany } from "@refinedev/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { aiQueryKeys, fetchAiDispatchSession, startAiDispatchRun } from "@/api/ai/ai.api";
import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import { tmsKeys } from "@/api/tms-flow/tmsFlow.api";
import { useAiFeatures } from "@/hooks/ai/useAiFeatures";
import { useLoadAiGaps } from "@/hooks/ai/useLoadAiGaps";
import { useAiDecisionActions } from "@/hooks/tms-flow/useAiDecisionActions";
import type { DispatchOrder } from "@/hooks/tms-flow/useDispatchOrders";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { dispatchChecks, isTruckBlocked } from "@/utils/tms-flow/dispatchChecks";
import { DISPATCH_EVIDENCE_RULE, parseDispatchEvidence } from "@/utils/tms-flow/dispatchEvidence";

const useAllowed = (action: string) => {
  const { data, isLoading } = useCan({ resource: "ai-dispatch", action });
  return { can: data?.can === true, isLoading };
};

export const useDispatchPermissions = () => {
  const view = useAllowed("AI_DISPATCH_VIEW");
  const run = useAllowed("AI_DISPATCH_RUN");
  const approve = useAllowed("AI_DISPATCH_APPROVE");
  return { canApprove: approve.can, canRun: run.can, canView: view.can, isLoading: view.isLoading };
};

export function useDispatchSuggestion(
  order: DispatchOrder | undefined,
  { canView, requestedDecisionId }: { canView: boolean; requestedDecisionId: string | null },
) {
  const { tenant } = useCurrentTenant();
  const queryClient = useQueryClient();
  const actions = useAiDecisionActions();
  const features = useAiFeatures();
  const canViewDriver = useCan({ resource: "drivers", action: "show" }).data?.can === true;
  const [chosenId, setChosenId] = useState(requestedDecisionId);

  const loadId = order?.load.id ?? "";
  const suggestions = useMemo(() => order?.suggestions ?? [], [order?.suggestions]);
  const truckIds = [...new Set(suggestions.map(({ truckId }) => truckId))];
  const truckQuery = useMany<TruckResponse>({
    ids: truckIds,
    resource: "trucks",
    errorNotification: false,
    queryOptions: { enabled: truckIds.length > 0, retry: false },
  });
  const truckOf = (truckId: string) => truckQuery.data?.data.find(({ id }) => id === truckId);

  const selected =
    suggestions.find(({ decisionId }) => decisionId === chosenId)
    ?? suggestions.find(({ truckId }) => order && !isTruckBlocked(order.load, truckOf(truckId)))
    ?? suggestions[0];

  const driverId = selected?.driverId ?? "";
  const driver = useQuery({
    queryKey: ["drivers", "profile-summary", tenant?.tenantKey, driverId],
    queryFn: ({ signal }) => driverProfileApi.getSummary(driverId, signal),
    enabled: Boolean(driverId) && canViewDriver,
    staleTime: 60_000,
    retry: false,
  });

  const sessionId = order?.status?.latestSessionId ?? "";
  const session = useQuery({
    queryKey: aiQueryKeys.session(tenant?.tenantKey, sessionId),
    queryFn: ({ signal }) => fetchAiDispatchSession(sessionId, signal),
    enabled: Boolean(sessionId) && canView,
    staleTime: 60_000,
    retry: false,
  });
  const gaps = useLoadAiGaps({ loadId, enabled: canView && features.enabled });

  const run = useMutation({
    mutationFn: (instructions: string) => startAiDispatchRun(loadId, { instructions }),
    onSuccess: async () => {
      setChosenId(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: tmsKeys.all }),
        queryClient.invalidateQueries({ queryKey: ["ai"] }),
      ]);
    },
  });

  return {
    actions,
    checks:
      order && selected
        ? dispatchChecks({ driver: driver.data, load: order.load, suggestion: selected, truck: truckOf(selected.truckId) })
        : [],
    choose: setChosenId,
    excluded: parseDispatchEvidence(gaps.activeGaps.find(({ ruleCode }) => ruleCode === DISPATCH_EVIDENCE_RULE)?.question),
    isDryRun: features.dryRun,
    isAiOff: !features.isLoading && !features.enabled,
    /** Đã từng xếp cho đơn này, nên không có đề xuất nghĩa là không tìm được xe. */
    hasRun: Boolean(order?.status?.latestRunAt ?? order?.status?.latestSessionId),
    run,
    selected,
    session: session.data,
    suggestions,
    truckOf,
  };
}
