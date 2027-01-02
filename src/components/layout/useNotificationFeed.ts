import { useCan, useList } from "@refinedev/core";

import { useNotificationAlerts } from "@/components/layout/useNotificationAlerts";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { Notification } from "@/types/notifications/notifications.types";
import { unreadCountLabel } from "@/utils/notifications/unreadCount";

/** Số tin tải về để đếm chưa đọc; bảng xổ xuống chỉ hiện `VISIBLE_COUNT` tin đầu. */
const PAGE_SIZE = 20;
const VISIBLE_COUNT = 5;

const REFRESH_MS = 10_000;
/** Tải lỗi thì thử lại thưa hơn; ngừng hẳn sẽ bỏ sót sự cố nguy cấp tới khi tải lại trang. */
const REFRESH_AFTER_ERROR_MS = 60_000;

/** Dữ liệu cho chuông: các tin mới nhất, tự làm mới. `enabled` tắt khi khung không có chuông. */
export const useNotificationFeed = ({ enabled = true }: { enabled?: boolean } = {}) => {
  const { tenant } = useCurrentTenant();
  const access = useCan({ resource: "notifications", action: "list" });
  const canView = enabled && access.data?.can === true;

  const { data, isLoading, isError, error, refetch, isFetching } =
    useList<Notification>({
      // Chuông tự báo lỗi trong bảng tin; mỗi phút hiện thêm một hộp báo thì chỉ gây nhiễu.
      errorNotification: false,
      resource: "notifications",
      pagination: { current: 1, pageSize: PAGE_SIZE },
      queryOptions: {
        refetchInterval: (_data, query) =>
          query?.state?.status === "error" ? REFRESH_AFTER_ERROR_MS : REFRESH_MS,
        enabled: Boolean(tenant?.tenantKey && canView),
        queryKey: ["notification-header", tenant?.tenantKey],
      },
    });

  useNotificationAlerts(data?.data, tenant?.tenantKey);
  const notifications = data?.data ?? [];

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
