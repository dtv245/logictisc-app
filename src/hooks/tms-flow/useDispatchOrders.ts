/** Các đơn chờ xe và đơn đang chọn (`?shipment=`, hoặc đơn của đề xuất `?decision=`). */
import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import {
  useInfiniteTmsUnassignedLoads,
  useLoadAiStatuses,
  usePendingSuggestions,
  useTmsLoad,
} from "@/hooks/tms-flow/useTmsQueries";
import type { Load } from "@/types/loads/load.types";
import type { TmsAiLoadStatus, TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";

export interface DispatchOrder {
  load: Load;
  /** Số thông tin bắt buộc còn thiếu; backend từ chối xếp xe khi khác 0. */
  gapCount: number;
  isLocked: boolean;
  suggestions: TmsAiSuggestion[];
  status?: TmsAiLoadStatus;
}

const byRank = (left: TmsAiSuggestion, right: TmsAiSuggestion) => (left.rank ?? 99) - (right.rank ?? 99);

/** Đơn lấy hàng ở tỉnh hoặc thành phố đang tìm. */
const picksUpIn = (load: Load, place: string) =>
  [load.originAddressState, load.originAddressCity].some((value) => value?.trim().toLowerCase() === place.toLowerCase());

export function useDispatchOrders({ canViewSuggestions }: { canViewSuggestions: boolean }) {
  const [params, setParams] = useSearchParams();
  const queue = useInfiniteTmsUnassignedLoads();
  const pending = usePendingSuggestions({ enabled: canViewSuggestions });

  const waiting = useMemo(() => {
    const byId = new Map<string, Load>();
    for (const { page } of queue.data?.pages ?? []) for (const load of page.items) byId.set(load.id, load);
    return [...byId.values()];
  }, [queue.data?.pages]);

  const decisionId = params.get("decision");
  const number = params.get("q");
  /** Chỉ xem đơn lấy hàng ở nơi này, khi tìm đơn chiều về từ màn Lợi nhuận. */
  const from = params.get("from")?.trim() || undefined;
  const requestedId =
    params.get("shipment")
    ?? params.get("load")
    ?? pending.data?.find((item) => item.decisionId === decisionId)?.loadId
    ?? waiting.find((load) => String(load.number) === number)?.id;
  // Đơn mở từ màn khác có thể chưa nằm trong trang đã tải, hoặc đã có xe.
  const isRequestedListed = waiting.some(({ id }) => id === requestedId);
  const requested = useTmsLoad(requestedId && !queue.isLoading && !isRequestedListed ? requestedId : undefined);
  const requestedLoad = isRequestedListed ? undefined : requested.data?.raw;
  const isRequestedAssigned = Boolean(requestedLoad?.assignedTruckId);

  const loads = useMemo(() => {
    const nearby = from ? waiting.filter((load) => picksUpIn(load, from)) : waiting;
    return requestedLoad && !isRequestedAssigned ? [requestedLoad, ...nearby] : nearby;
  }, [from, isRequestedAssigned, requestedLoad, waiting]);
  const loadIds = useMemo(() => loads.slice(0, 100).map(({ id }) => id), [loads]);
  const statuses = useLoadAiStatuses(loadIds, { enabled: canViewSuggestions });

  const orders = useMemo<DispatchOrder[]>(
    () =>
      loads.map((load) => {
        const status = statuses.data?.find(({ loadId }) => loadId === load.id);
        const gapCount = status?.blockingGapsCount ?? 0;
        return {
          load,
          gapCount,
          isLocked: gapCount > 0 || !load.weightLbs,
          status,
          suggestions: (pending.data ?? []).filter(({ loadId }) => loadId === load.id).sort(byRank),
        };
      }),
    [loads, pending.data, statuses.data],
  );

  const isLoading =
    queue.isLoading || (canViewSuggestions && pending.isLoading) || (requested.isFetching && !requested.data);
  // Link chỉ đích danh một đơn mà đơn đó không còn chờ xe thì không tự nhảy sang đơn khác.
  const isDirected = Boolean(requestedId ?? number);
  const selected = isDirected
    ? orders.find(({ load }) => load.id === requestedId)
    : (orders.find(({ suggestions }) => suggestions.length > 0) ?? orders.find(({ isLocked }) => !isLocked));

  return {
    from,
    clearFrom: () =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.delete("from");
          return next;
        },
        { replace: true },
      ),
    orders,
    selected,
    select: (loadId: string) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const key of ["decision", "filter", "load", "q"]) next.delete(key);
          next.set("shipment", loadId);
          return next;
        },
        { replace: true },
      ),
    /** Đơn được mở từ link nhưng không còn chờ xe. */
    notWaiting: isLoading || selected || !isDirected ? undefined : { load: requestedLoad, number: number ?? undefined },
    decisionId,
    error: orders.length > 0 ? null : queue.error,
    pendingError: pending.error,
    hasMore: queue.hasNextPage === true,
    isLoading,
    isLoadingMore: queue.isFetchingNextPage,
    loadMore: () => void queue.fetchNextPage(),
    refetch: () => {
      void queue.refetch();
      if (!canViewSuggestions) return;
      void pending.refetch();
      void statuses.refetch();
    },
    refetching: queue.isFetching || pending.isFetching,
    // Lọc theo nơi lấy chỉ làm trên các đơn đã tải, nên còn trang sau thì chưa biết hết.
    total: from ? orders.length : (queue.data?.pages.at(-1)?.page.totalItems ?? orders.length),
    isTotalLowerBound: from
      ? queue.hasNextPage === true
      : queue.data?.pages.some(({ countIsLowerBound }) => countIsLowerBound) === true,
  };
}
