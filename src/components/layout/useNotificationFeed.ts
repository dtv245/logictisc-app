import { useCan, useList } from "@refinedev/core";
import { useEffect, useRef } from "react";

import { useCurrentTenant } from "@/hooks/useCurrentTenant";
import type { Notification } from "@/types/notifications/notifications.types";
import { playNotificationSound } from "@/utils/notifications/notificationSound";
import { unreadCountLabel } from "@/utils/notifications/unreadCount";

/** Số tin tải về để đếm chưa đọc; bảng xổ xuống chỉ hiện `VISIBLE_COUNT` tin đầu. */
const PAGE_SIZE = 20;
const VISIBLE_COUNT = 5;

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

/** Dữ liệu cho chuông trên đầu trang: các tin mới nhất, tự làm mới mỗi 10 giây. */
export const useNotificationFeed = () => {
  const { tenant } = useCurrentTenant();
  const access = useCan({ resource: "notifications", action: "list" });
  const canView = access.data?.can === true;

  const { data, isLoading, isError, error, refetch, isFetching } =
    useList<Notification>({
      resource: "notifications",
      pagination: { current: 1, pageSize: PAGE_SIZE },
      queryOptions: {
        refetchInterval: (_data, query) =>
          query?.state?.status === "error" ? false : 10000,
        enabled: Boolean(tenant?.tenantKey && access.data?.can),
        queryKey: ["notification-header", tenant?.tenantKey],
      },
    });

  const notifications = data?.data ?? [];
  const unreadCount = notifications.filter((item) => !item.isRead).length;
  useUnreadSound(unreadCount, notifications.length);

  return {
    canView,
    error,
    isError,
    isFetching,
    isLoading,
    latest: notifications.slice(0, VISIBLE_COUNT),
    refetch,
    unreadLabel: unreadCountLabel(notifications, data?.total ?? 0),
  };
};

export type NotificationFeed = ReturnType<typeof useNotificationFeed>;
