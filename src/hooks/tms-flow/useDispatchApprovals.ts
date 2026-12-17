import { useCallback, useMemo, useState } from "react";

import type { TmsApproval } from "@/types/tms-flow/tmsFlow.types";

interface UseDispatchApprovalsOptions {
  approvals: readonly TmsApproval[];
  /** `?decision=` — pins one pending decision. */
  decisionParam: string | null;
  /** `?load=` (or `?shipment=`) — pins the decision of one load. */
  loadParam: string | null;
  /** Load open in the detail panel; its decisions are listed there. */
  focusedShipmentId: string | undefined;
}

/**
 * SPLIT-01: which AI decisions the dispatch page shows and which are ticked
 * for bulk approval.
 */
export function useDispatchApprovals({
  approvals,
  decisionParam,
  loadParam,
  focusedShipmentId,
}: UseDispatchApprovalsOptions) {
  const [selectedDecisionIds, setSelectedDecisionIds] = useState<Set<string>>(() => new Set());

  // Explicit decision/load params never fall back to another pending decision:
  // doing so silently reviews the wrong load. Only the bare route picks the first.
  const selectedApproval = useMemo(() => {
    if (decisionParam) {
      return approvals.find((item) => item.suggestion.decisionId === decisionParam);
    }
    if (loadParam) {
      return approvals.find((item) => item.load?.id === loadParam);
    }
    return approvals[0];
  }, [approvals, decisionParam, loadParam]);

  const selectedApprovals = useMemo(
    () => approvals.filter((approval) => selectedDecisionIds.has(approval.suggestion.decisionId)),
    [approvals, selectedDecisionIds],
  );

  const focusApprovals = useMemo(
    () =>
      focusedShipmentId
        ? approvals.filter(
            (item) =>
              item.load?.id === focusedShipmentId ||
              item.suggestion.loadId === focusedShipmentId,
          )
        : [],
    [approvals, focusedShipmentId],
  );

  const isDecisionSelected = useCallback(
    (decisionId: string) => selectedDecisionIds.has(decisionId),
    [selectedDecisionIds],
  );

  const allSelected = approvals.every((item) => selectedDecisionIds.has(item.suggestion.decisionId));

  const toggleDecision = useCallback((decisionId: string, checked: boolean) => {
    setSelectedDecisionIds((current) => {
      const next = new Set(current);
      if (checked) next.add(decisionId);
      else next.delete(decisionId);
      return next;
    });
  }, []);

  const toggleAll = useCallback(
    (checked: boolean) => {
      setSelectedDecisionIds((current) => {
        const next = new Set(current);
        approvals.forEach((item) => {
          if (checked) next.add(item.suggestion.decisionId);
          else next.delete(item.suggestion.decisionId);
        });
        return next;
      });
    },
    [approvals],
  );

  const clearSelection = useCallback(() => setSelectedDecisionIds(new Set()), []);

  return {
    allSelected,
    clearSelection,
    focusApprovals,
    isDecisionSelected,
    selectedApproval,
    selectedApprovals,
    toggleAll,
    toggleDecision,
  };
}
