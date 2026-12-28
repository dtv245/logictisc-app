import { useCallback } from "react";

import { useAllowedNavKeys } from "@/components/layout/useAllowedNavKeys";
import { NOTIFICATION_KINDS, notificationEventType } from "@/config/notificationKinds";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import type { Notification } from "@/types/notifications/notifications.types";

/** Màn xử lý của một thông báo; `undefined` khi loại đó không có màn hoặc người dùng không được xem. */
export const useNotificationTarget = () => {
  const { data: currentUser } = useCurrentUser();
  const allowedKeys = useAllowedNavKeys(currentUser);

  return useCallback(
    (notification: Notification) => {
      const { target } = NOTIFICATION_KINDS[notificationEventType(notification)];
      return target && allowedKeys.has(target.navKey)
        ? { href: target.href(notification), labelKey: target.labelKey }
        : undefined;
    },
    [allowedKeys],
  );
};
