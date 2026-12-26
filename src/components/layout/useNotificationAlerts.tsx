/** Thông báo nổi ở góc màn hình (CM-02) cho các tin đến sau khi mở app. */
import { CloseCircleFilled, ExclamationCircleFilled, WarningFilled } from "@ant-design/icons";
import { App, Button, theme } from "antd";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { useNotificationTarget } from "@/components/layout/useNotificationTarget";
import { NOTIFICATION_SEVERITIES, notificationEventType, notificationSeverity } from "@/config/notificationKinds";
import { routes } from "@/constants/routes";
import type { Notification, NotificationEventType } from "@/types/notifications/notifications.types";
import { addToAlertGroups, type AlertGroup } from "@/utils/notifications/alertGroups";
import { playNotificationSound } from "@/utils/notifications/notificationSound";

/** Số giây hiện, 0 là hiện tới khi bấm tắt. Mức "Để biết" không nổi lên, chỉ nằm trong chuông. */
const ALERTS = {
  CRITICAL: { seconds: 0, Icon: CloseCircleFilled, color: "red7" },
  HIGH: { seconds: 10, Icon: WarningFilled, color: "orange7" },
  MEDIUM: { seconds: 6, Icon: ExclamationCircleFilled, color: "gold6" },
  INFO: undefined,
} as const;

const keyOf = (type: NotificationEventType) => `notification-alert-${type}`;

/** `items` là danh sách mới nhất của chuông, `undefined` khi chưa tải xong. */
export const useNotificationAlerts = (items: Notification[] | undefined, tenantKey: string | undefined) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const { notification: corner } = App.useApp();
  const navigate = useNavigate();
  const targetOf = useNotificationTarget();
  const seenIds = useRef<Set<string>>();
  const groups = useRef(new Map<NotificationEventType, AlertGroup>());

  // Đổi công ty hoặc đăng xuất: gỡ thông báo của công ty cũ và bắt đầu lại.
  useEffect(() => {
    const opened = groups.current;
    return () => {
      opened.forEach(({ type }) => corner.destroy(keyOf(type)));
      opened.clear();
      seenIds.current = undefined;
    };
  }, [corner, tenantKey]);

  useEffect(() => {
    if (!items) return;
    const seen = seenIds.current;
    seenIds.current = new Set([...(seen ?? []), ...items.map(({ id }) => id)]);
    // Lần tải đầu chỉ ghi nhớ: tin cũ đã có trong chuông.
    if (!seen) return;

    // Backend chỉ có lệnh đọc hết, nên một tin đã đọc nghĩa là cả nhóm đã đọc.
    const readIds = new Set(items.filter(({ isRead }) => isRead).map(({ id }) => id));
    groups.current.forEach((group) => {
      if (!group.items.some(({ id }) => readIds.has(id))) return;
      corner.destroy(keyOf(group.type));
      groups.current.delete(group.type);
    });

    const arrivals = items.filter(
      (item) => !item.isRead && !seen.has(item.id) && ALERTS[notificationSeverity(item)],
    );
    if (arrivals.some((item) => notificationSeverity(item) === "CRITICAL")) playNotificationSound();

    for (const group of addToAlertGroups(groups.current, arrivals, notificationEventType, Date.now())) {
      const [latest] = group.items;
      const count = group.items.length;
      // Nhóm lấy mức gấp nhất trong các tin của nó.
      const severity = NOTIFICATION_SEVERITIES.find((level) =>
        group.items.some((item) => notificationSeverity(item) === level),
      );
      const alert = severity && ALERTS[severity];
      if (!latest || !alert) continue;

      const target = count === 1 ? targetOf(latest) : undefined;
      const key = keyOf(group.type);
      const color = token[alert.color];
      corner.open({
        key,
        message:
          count === 1
            ? latest.title
            : t("notifications.center.grouped", { count, kind: t(`notifications.center.kinds.${group.type}`) }),
        description: latest.message,
        icon: <alert.Icon style={{ color }} />,
        duration: alert.seconds,
        role: severity === "CRITICAL" ? "alert" : "status",
        style: { borderInlineStart: `4px solid ${color}` },
        actions: (
          <Button
            onClick={() => {
              corner.destroy(key);
              navigate(target?.href ?? routes.resources.notifications.list);
            }}
            size="small"
          >
            {t(target?.labelKey ?? "notifications.viewAll")}
          </Button>
        ),
      });
    }
  }, [corner, items, navigate, t, targetOf, token]);
};
