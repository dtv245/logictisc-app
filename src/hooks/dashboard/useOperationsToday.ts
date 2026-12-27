/**
 * Mọi số liệu của tab "Vận hành hôm nay". Mỗi nguồn tự tải và tự báo lỗi, nên một API hỏng
 * không làm trắng cả trang; người dùng không được đọc nguồn nào thì phần đó để trống.
 */
import { useCan, useList } from "@refinedev/core";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import { fetchTripPlans } from "@/api/trips/tripTracking.api";
import { useCurrentTenant } from "@/hooks/useCurrentTenant";
import { useMinuteClock } from "@/hooks/useMinuteClock";
import { useDispatchPermissions } from "@/hooks/tms-flow/useDispatchSuggestion";
import { useFleet } from "@/hooks/tms-flow/useFleet";
import {
  useInfiniteTmsRiskLoads,
  useInfiniteTmsUnassignedLoads,
  usePendingSuggestions,
  useTmsLoads,
} from "@/hooks/tms-flow/useTmsQueries";
import { useTripsByStatus } from "@/hooks/tms-flow/useTripsByStatus";
import type { ApiError } from "@/types/api.types";
import type { CardState } from "@/types/dashboard/overview.types";
import type { Load } from "@/types/loads/load.types";
import type { Notification } from "@/types/notifications/notifications.types";
import type { TripPlan } from "@/types/tms-flow/fleet.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import type { Trip } from "@/types/trips/trip.types";
import { buildTasks, urgentWaitingLoads } from "@/utils/dashboard/tasks";
import { buildTruckSchedule, driversOfToday, openIncidents, tripsOfToday } from "@/utils/dashboard/today";
import { ATTENDANCE_TIME_ZONE, formatDateInZone } from "@/utils/drivers/attendance";

const REFRESH_MS = 60_000;
const SLOW_REFRESH_MS = 5 * 60_000;
const BOARD_PAGE_SIZE = 50;
/** Điểm dừng của chuyến chờ phát lệnh đọc từng chuyến một, nên chỉ đọc chừng này chuyến mới nhất. */
const MAX_PLANNED_TRIPS = 30;
export const EXPIRING_DAYS = 30;

const NO_TRIPS: Trip[] = [];
const NO_PLANS: Record<string, TripPlan> = {};
const NO_SUGGESTIONS: TmsAiSuggestion[] = [];

interface QueryLike {
  data?: unknown;
  error: unknown;
  isFetching: boolean;
  isLoading: boolean;
  refetch: () => unknown;
}

/** Truy vấn đang tắt vẫn báo `isLoading`, nên chỉ coi là đang tải khi thật sự có lượt gọi. */
const stateOf = (query: QueryLike): CardState => ({
  error: query.data === undefined ? query.error : undefined,
  isLoading: query.isLoading && query.isFetching,
  refetch: () => void query.refetch(),
});

const useAllowed = (resource: string, action: string) => useCan({ action, resource }).data?.can === true;

export const useOperationsToday = () => {
  const { tenant } = useCurrentTenant();
  const tenantKey = tenant?.tenantKey ?? "tenant";
  const now = useMinuteClock();
  const can = {
    attendance: useAllowed("drivers", "ATTENDANCE_VIEW"),
    drivers: useAllowed("drivers", "list"),
    notifications: useAllowed("notifications", "list"),
    suggestions: useDispatchPermissions().canView,
    trips: useAllowed("trips", "list"),
    trucks: useAllowed("trucks", "list"),
  };

  const fleet = useFleet({ enabled: can.trucks });
  const planned = useTripsByStatus("PLANNED", can.trips);
  const completed = useTripsByStatus("COMPLETED", can.trips);
  const plannedTrips = planned.data?.data ?? NO_TRIPS;
  const plannedIds = useMemo(
    () => plannedTrips.slice(0, MAX_PLANNED_TRIPS).map((trip) => String(trip.id)),
    [plannedTrips],
  );
  const plannedPlans = useQuery({
    enabled: plannedIds.length > 0,
    keepPreviousData: true,
    queryFn: ({ signal }) => fetchTripPlans(plannedIds, { signal, withEta: false }),
    queryKey: ["tms", tenantKey, "planned-trip-plans", plannedIds],
    refetchInterval: SLOW_REFRESH_MS,
    retry: false,
  });

  const loads = useTmsLoads({ refreshIntervalMs: REFRESH_MS });
  const waitingBoard = useInfiniteTmsUnassignedLoads({ pageSize: BOARD_PAGE_SIZE, refreshIntervalMs: REFRESH_MS });
  const riskBoard = useInfiniteTmsRiskLoads({ pageSize: BOARD_PAGE_SIZE, refreshIntervalMs: REFRESH_MS });
  const pending = usePendingSuggestions({ enabled: can.suggestions, refreshIntervalMs: REFRESH_MS });

  const expiring = useQuery({
    enabled: can.drivers,
    queryFn: ({ signal }) => driverProfileApi.listExpiring({ days: EXPIRING_DAYS, page: 1, pageSize: 20 }, signal),
    queryKey: ["drivers", "expiring", tenantKey, EXPIRING_DAYS],
    refetchInterval: SLOW_REFRESH_MS,
    retry: false,
  });
  const today = formatDateInZone(new Date(now), ATTENDANCE_TIME_ZONE);
  const attendance = useQuery({
    enabled: can.attendance,
    queryFn: ({ signal }) =>
      driverAttendanceApi.getOverview(
        { from: today, page: 1, pageSize: 100, timezone: ATTENDANCE_TIME_ZONE, to: today },
        signal,
      ),
    queryKey: ["drivers", "attendance-overview", tenantKey, today],
    refetchInterval: REFRESH_MS,
    retry: false,
  });
  const notifications = useList<Notification, ApiError>({
    errorNotification: false,
    pagination: { current: 1, pageSize: 5 },
    queryOptions: { enabled: can.notifications, refetchInterval: REFRESH_MS, retry: false },
    resource: "notifications",
  });

  const waiting = useMemo(
    () => (waitingBoard.data?.pages ?? []).flatMap(({ page }) => page.items as Load[]),
    [waitingBoard.data?.pages],
  );
  const risky = useMemo(
    () => (riskBoard.data?.pages ?? []).flatMap(({ shipments }) => shipments),
    [riskBoard.data?.pages],
  );
  const loadsById = useMemo(
    () => new Map((loads.data?.collection.items ?? []).map((load) => [load.id, load])),
    [loads.data?.collection.items],
  );
  const suggestions = pending.data ?? NO_SUGGESTIONS;
  const { plans, trips: openTrips, vehicles } = fleet;
  const plansOfPlanned = plannedPlans.data ?? NO_PLANS;
  const trips = useMemo(
    () => tripsOfToday(openTrips, plannedTrips, { ...plans, ...plansOfPlanned }, now),
    [now, openTrips, plannedTrips, plans, plansOfPlanned],
  );
  const attendanceRows = attendance.data?.items ?? [];
  const expiringItems = [...(expiring.data?.items ?? [])]
    .sort((left, right) => left.daysUntilExpiry - right.daysUntilExpiry);

  const fleetState: CardState = {
    error: fleet.isError,
    isLoading: can.trucks && fleet.isLoading,
    refetch: fleet.refetch,
  };
  const tripsState: CardState = {
    error: (fleet.tripsError && fleet.trips.length === 0) || (planned.isError && !planned.data),
    isLoading: can.trips && (fleet.isTripsLoading || planned.isLoading || (plannedPlans.isLoading && plannedPlans.isFetching)),
    refetch: () => {
      fleet.refetch();
      void planned.refetch();
    },
  };
  const sources = [loads, waitingBoard, riskBoard, pending, expiring, attendance, notifications, planned];

  return {
    can,
    drivers: {
      items: driversOfToday(attendanceRows, vehicles),
      state: stateOf(attendance),
      total: attendance.data?.totalItems ?? 0,
    },
    expiring: { items: expiringItems, state: stateOf(expiring), total: expiring.data?.totalItems ?? 0 },
    fleet: { state: fleetState, vehicles },
    incidents: {
      hasMore: riskBoard.hasNextPage === true,
      items: openIncidents(risky),
      state: stateOf(riskBoard),
    },
    /** Có nguồn không tải lại được nên trên màn đang là số cũ. */
    isStale: sources.some(({ data, isError }) => isError && data !== undefined),
    /** Lúc tải số liệu gần nhất thành công. */
    loadedAt: loads.dataUpdatedAt || fleet.loadedAt,
    loads: { byId: loadsById, snapshot: loads.data, state: stateOf(loads) },
    notifications: { items: notifications.data?.data ?? [], state: stateOf(notifications) },
    now,
    schedule: buildTruckSchedule(vehicles, trips, completed.data?.data ?? NO_TRIPS, suggestions, waiting, now),
    suggestions,
    tasks: buildTasks({
      attendance: attendanceRows,
      expiring: expiringItems,
      now,
      risky: risky.map(({ raw }) => raw),
      suggestions,
      vehicles,
      waiting,
    }),
    tasksState: {
      // Thiếu cả hai danh sách đơn thì không thể nói là "không có việc gấp".
      error: waitingBoard.data === undefined && riskBoard.data === undefined ? (waitingBoard.error ?? riskBoard.error) : undefined,
      isLoading: waitingBoard.isLoading || riskBoard.isLoading,
      refetch: () => void Promise.all([waitingBoard.refetch(), riskBoard.refetch()]),
    } satisfies CardState,
    /** Có nguồn chưa tải được nên danh sách việc có thể thiếu. */
    tasksIncomplete: [waitingBoard, riskBoard, expiring, attendance].some(({ data, isError }) => isError && data === undefined)
      || fleet.tripsError,
    trips: { items: trips, state: tripsState },
    urgentCount: urgentWaitingLoads(waiting, now).length,
    waiting: { items: waiting, state: stateOf(waitingBoard), total: waitingBoard.data?.pages[0]?.page.totalItems ?? 0 },
  };
};

export type OperationsToday = ReturnType<typeof useOperationsToday>;
