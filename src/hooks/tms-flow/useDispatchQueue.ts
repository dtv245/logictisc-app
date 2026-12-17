import {
  useCallback,
  useMemo,
  useRef,
  type UIEvent,
  type WheelEvent,
} from "react";

import { QUEUE_SCROLL_THRESHOLD_PX } from "@/constants/tms-flow/dispatchQueue";
import type { useTmsWorkspace } from "@/hooks/tms-flow/useTmsWorkspace";
import type { TmsQueueCounts, TmsQueueFilter } from "@/types/tms-flow/tmsFlow.types";
import {
  matchesTmsQuery,
  selectTmsCounts,
  selectTmsQueue,
} from "@/utils/tms-flow/status";

interface UseDispatchQueueOptions {
  workspace: ReturnType<typeof useTmsWorkspace>;
  filter: TmsQueueFilter;
  /** Search text, already deferred by the caller. */
  query: string;
}

/**
 * SPLIT-01: the dispatch queue — filter counts, the visible shipments for the
 * active filter, and infinite loading of the next page while scrolling.
 */
export function useDispatchQueue({ workspace, filter, query }: UseDispatchQueueOptions) {
  const {
    approvals,
    approvalIds,
    collection,
    loads,
    riskCollection,
    riskLoads,
    riskShipments,
    shipments,
    unassignedCollection,
    unassignedLoads,
    unassignedShipments,
  } = workspace;
  const fallbackCounts = useMemo(
    () => selectTmsCounts(shipments, approvals.length),
    [shipments, approvals.length],
  );
  const counts: TmsQueueCounts = useMemo(
    () => ({
      all: collection?.totalItems ?? fallbackCounts.all,
      atRisk: riskCollection?.totalItems ?? fallbackCounts.atRisk,
      unassigned: unassignedCollection?.totalItems ?? fallbackCounts.unassigned,
      approvals: approvals.length,
    }),
    [
      collection?.totalItems,
      fallbackCounts,
      riskCollection?.totalItems,
      unassignedCollection?.totalItems,
      approvals.length,
    ],
  );
  const queue = useMemo(() => {
    if ((filter === "at-risk" || filter === "overdue") && riskShipments !== undefined) {
      return selectTmsQueue(riskShipments, filter, query, approvalIds);
    }
    if (filter === "unassigned" && unassignedShipments !== undefined) {
      return unassignedShipments.filter((shipment) => matchesTmsQuery(shipment, query));
    }
    if (filter === "approvals" || filter === "ai-pending") {
      return selectTmsQueue(workspace.allKnownShipments ?? shipments, filter, query, approvalIds);
    }
    if (filter === "in-transit" && workspace.allKnownShipments !== undefined) {
      return selectTmsQueue(workspace.allKnownShipments, filter, query, approvalIds);
    }
    return selectTmsQueue(shipments, filter, query, approvalIds);
  }, [
    filter,
    query,
    riskShipments,
    unassignedShipments,
    approvalIds,
    workspace.allKnownShipments,
    shipments,
  ]);

  const activeLoadsQuery =
    (filter === "at-risk" || filter === "overdue") && riskLoads
      ? riskLoads
      : filter === "unassigned" && unassignedLoads
      ? unassignedLoads
      : loads;
  const activeCollection =
    (filter === "at-risk" || filter === "overdue") && riskCollection !== undefined
      ? riskCollection
      : filter === "unassigned" && unassignedCollection !== undefined
      ? unassignedCollection
      : collection;

  const hasNextLoadsPage = Boolean(activeLoadsQuery.hasNextPage);
  const isFetchingNextLoadsPage = Boolean(activeLoadsQuery.isFetchingNextPage);
  const isLoadingMoreRef = useRef(false);

  const loadMoreShipments = useCallback(() => {
    if (
      !hasNextLoadsPage ||
      isFetchingNextLoadsPage ||
      isLoadingMoreRef.current ||
      typeof activeLoadsQuery.fetchNextPage !== "function"
    ) {
      return;
    }
    isLoadingMoreRef.current = true;
    Promise.resolve(activeLoadsQuery.fetchNextPage()).finally(() => {
      isLoadingMoreRef.current = false;
    });
  }, [activeLoadsQuery, hasNextLoadsPage, isFetchingNextLoadsPage]);

  const handleQueueScroll = useCallback(
    (event: UIEvent<HTMLDivElement>) => {
      const container = event.currentTarget;
      const remaining =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      if (remaining <= QUEUE_SCROLL_THRESHOLD_PX) {
        loadMoreShipments();
      }
    },
    [loadMoreShipments],
  );

  const handleQueueWheel = useCallback(
    (event: WheelEvent<HTMLDivElement>) => {
      if (event.deltaY <= 0) return;
      const container = event.currentTarget;
      const remaining =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      if (remaining <= QUEUE_SCROLL_THRESHOLD_PX) {
        loadMoreShipments();
      }
    },
    [loadMoreShipments],
  );

  return {
    activeCollection,
    counts,
    handleQueueScroll,
    handleQueueWheel,
    hasNextLoadsPage,
    isFetchingNextLoadsPage,
    loadMoreShipments,
    queue,
  };
}
