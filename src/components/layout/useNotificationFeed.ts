import { useCan, useDataProvider, useList } from "@refinedev/core";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { tmsKeys } from "@/api/tms-flow/tmsFlow.api";
import type { TmsLoadsPageSnapshot } from "@/hooks/tms-flow/useTmsQueries";
import { useCurrentTenant } from "@/hooks/useCurrentTenant";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import { playNotificationSound } from "@/utils/notifications/notificationSound";
import {
  summarizeTriagedNotifications,
  triageNotification,
} from "@/utils/notifications/notificationTriage";
import type {
  NotificationRecord,
  TriagedNotification,
} from "@/types/notifications/notificationTriage.types";

const PAGE_SIZE = 10;

/** Gộp trang đầu (tự làm mới) với các trang đã tải thêm, bỏ thông báo trùng. */
const mergeNotifications = (
  firstPage: readonly NotificationRecord[],
  extraPages: readonly NotificationRecord[],
): NotificationRecord[] => {
  const allFirstPageRead =
    firstPage.length > 0 && firstPage.every((item) => item.isRead);
  const byId = new Map<string, NotificationRecord>();
  for (const item of firstPage) {
    byId.set(item.id, item);
  }
  for (const item of extraPages) {
    if (!byId.has(item.id)) {
      byId.set(
        item.id,
        allFirstPageRead && !item.isRead ? { ...item, isRead: true } : item,
      );
    }
  }
  return [...byId.values()];
};

/** Gấp trước, chưa đọc trước, mới trước. */
const compareTriaged = (a: TriagedNotification, b: TriagedNotification) => {
  if (a.severityRank !== b.severityRank) {
    return a.severityRank - b.severityRank;
  }
  if (a.notification.isRead !== b.notification.isRead) {
    return a.notification.isRead ? 1 : -1;
  }
  return (
    new Date(b.notification.createdDate).getTime() -
    new Date(a.notification.createdDate).getTime()
  );
};

/** Lô hàng đã có trong cache màn điều phối, để gắn thông báo với lô mà không gọi thêm API. */
const useCachedShipments = (): readonly TmsShipmentView[] => {
  const queryClient = useQueryClient();
  return useMemo(() => {
    const queries = queryClient.getQueriesData<{
      pages?: readonly TmsLoadsPageSnapshot[];
    }>({ queryKey: tmsKeys.all });
    const byId = new Map<string, TmsShipmentView>();
    for (const [, queryData] of queries) {
      for (const pageSnapshot of queryData?.pages ?? []) {
        for (const shipment of pageSnapshot.shipments ?? []) {
          if (!byId.has(shipment.id)) {
            byId.set(shipment.id, shipment);
          }
        }
      }
    }
    return [...byId.values()];
  }, [queryClient]);
};

/** Phát âm thanh khi lần đầu có thông báo chưa đọc và mỗi lần số chưa đọc tăng. */
const useUnreadSound = (unreadCount: number, totalCount: number) => {
  const prevUnreadCountRef = useRef<number | null>(null);

  useEffect(() => {
    if (totalCount === 0) {
      prevUnreadCountRef.current = 0;
      return;
    }
    if (unreadCount > (prevUnreadCountRef.current ?? 0)) {
      playNotificationSound();
    }
    prevUnreadCountRef.current = unreadCount;
  }, [unreadCount, totalCount]);
};

/** Dữ liệu cho nút thông báo: trang đầu làm mới mỗi 10 giây, các trang sau tải khi cuộn. */
export const useNotificationFeed = () => {
  const getDataProvider = useDataProvider();
  const [extraPages, setExtraPages] = useState<NotificationRecord[]>([]);
  const [loadedPage, setLoadedPage] = useState(1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const isLoadingMoreRef = useRef(false);
  const { tenant } = useCurrentTenant();
  const access = useCan({ resource: "notifications", action: "list" });
  const canView = access.data?.can === true;

  const { data, isLoading, isError, error, refetch, isFetching } =
    useList<NotificationRecord>({
      resource: "notifications",
      pagination: { current: 1, pageSize: PAGE_SIZE },
      queryOptions: {
        refetchInterval: (_data, query) =>
          query?.state?.status === "error" ? false : 10000,
        enabled: Boolean(tenant?.tenantKey && access.data?.can),
        queryKey: ["notification-header", tenant?.tenantKey],
      },
    });

  const firstPageItems = useMemo(
    () => (data?.data ?? []) as NotificationRecord[],
    [data?.data],
  );
  const totalItems = data?.total ?? firstPageItems.length;
  const notifications = useMemo(
    () => mergeNotifications(firstPageItems, extraPages),
    [extraPages, firstPageItems],
  );

  const cachedShipments = useCachedShipments();
  const triagedNotifications = useMemo(() => {
    const context = { shipments: cachedShipments, approvals: [] };
    return notifications
      .map((item) => triageNotification(item, context))
      .sort(compareTriaged);
  }, [cachedShipments, notifications]);
  const severityCounts = useMemo(
    () => summarizeTriagedNotifications(triagedNotifications),
    [triagedNotifications],
  );

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.isRead).length,
    [notifications],
  );
  useUnreadSound(unreadCount, notifications.length);

  const hasNextPage =
    notifications.length > 0 &&
    notifications.length < totalItems &&
    firstPageItems.length >= PAGE_SIZE;

  const loadMore = useCallback(async () => {
    if (
      !hasNextPage ||
      isLoading ||
      isError ||
      isLoadingMoreRef.current ||
      !tenant?.tenantKey ||
      !canView
    ) {
      return;
    }

    const nextPage = loadedPage + 1;
    isLoadingMoreRef.current = true;
    setIsLoadingMore(true);
    try {
      const response = await getDataProvider().getList<NotificationRecord>({
        resource: "notifications",
        pagination: { current: nextPage, pageSize: PAGE_SIZE },
      });
      const nextItems = (response.data ?? []) as NotificationRecord[];
      if (nextItems.length > 0) {
        setExtraPages((prev) => [...prev, ...nextItems]);
        setLoadedPage(nextPage);
      }
    } catch {
      // Giữ nguyên danh sách hiện tại nếu tải trang tiếp theo thất bại tạm thời
    } finally {
      isLoadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [
    canView,
    getDataProvider,
    hasNextPage,
    isError,
    isLoading,
    loadedPage,
    tenant?.tenantKey,
  ]);

  return {
    canView,
    error,
    hasNextPage,
    isError,
    isFetching,
    isLoading,
    isLoadingMore,
    loadMore,
    refetch,
    severityCounts,
    triagedNotifications,
    unreadCount,
  };
};

export type NotificationFeed = ReturnType<typeof useNotificationFeed>;
