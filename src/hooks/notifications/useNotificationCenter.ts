/** Dữ liệu và bộ lọc của trang Thông báo. API chỉ phân trang, nên lọc và đếm trên trang đã tải. */
import { useState } from "react";

import {
  NOTIFICATION_KINDS,
  notificationEventType,
  notificationSeverity,
} from "@/config/notificationKinds";
import { MAX_LIST_PAGE_SIZE } from "@/constants/pagination";
import { usePaginatedTable } from "@/hooks/crud/usePaginatedTable";
import type { ApiHttpError } from "@/lib/httpError";
import type {
  Notification,
  NotificationGroup,
  NotificationSeverity,
} from "@/types/notifications/notifications.types";
import { unreadCountLabel } from "@/utils/notifications/unreadCount";

export type NotificationGroupFilter = NotificationGroup | "all";
export const NOTIFICATION_GROUP_FILTERS: readonly NotificationGroupFilter[] = [
  "all",
  "operations",
  "documents",
  "finance",
];

const inGroup = (group: NotificationGroupFilter) => (notification: Notification) =>
  group === "all" || NOTIFICATION_KINDS[notificationEventType(notification)].group === group;

export const useNotificationCenter = () => {
  const [group, setGroup] = useState<NotificationGroupFilter>("all");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [severity, setSeverity] = useState<NotificationSeverity>();

  // Tải trang lớn nhất API cho phép để bộ lọc và số đếm bao được nhiều tin nhất.
  const { current, pageSize, setCurrent, tableQueryResult } = usePaginatedTable<Notification, ApiHttpError>({
    resource: "notifications",
    pagination: { pageSize: MAX_LIST_PAGE_SIZE },
  });
  const items = tableQueryResult.data?.data ?? [];
  const total = tableQueryResult.data?.total ?? 0;

  return {
    current,
    groupCounts: NOTIFICATION_GROUP_FILTERS.map((key) => ({ key, count: items.filter(inGroup(key)).length })),
    group,
    isFiltered: group !== "all" || unreadOnly || severity !== undefined,
    loadedCount: items.length,
    pageSize,
    query: tableQueryResult,
    resetFilters: () => {
      setGroup("all");
      setUnreadOnly(false);
      setSeverity(undefined);
    },
    setCurrent,
    setGroup,
    setSeverity,
    setUnreadOnly,
    severity,
    total,
    unreadLabel: unreadCountLabel(items, total),
    unreadOnly,
    visible: items
      .filter(inGroup(group))
      .filter((item) => !unreadOnly || !item.isRead)
      .filter((item) => severity === undefined || notificationSeverity(item) === severity),
  };
};

export type NotificationCenter = ReturnType<typeof useNotificationCenter>;
