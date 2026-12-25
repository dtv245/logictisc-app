import { Button, Typography } from "antd";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { NotificationKindIcon } from "@/components/layout/NotificationKindIcon";
import { StatusTag } from "@/components/ui/StatusTag";
import {
  NOTIFICATION_SEVERITY_TONES,
  notificationEventType,
  notificationSeverity,
} from "@/config/notificationKinds";
import type { Notification } from "@/types/notifications/notifications.types";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { formatNotificationTime } from "@/utils/notifications/notificationTime";

interface NotificationRowProps {
  notification: Notification;
  target?: { href: string; labelKey: string };
}

/** Một thông báo trên trang; nút bên phải mở màn xử lý. */
export const NotificationRow = ({ notification, target }: NotificationRowProps) => {
  const { i18n, t } = useTranslation();
  const navigate = useNavigate();
  const { createdDate, isRead, message, title } = notification;
  const severity = notificationSeverity(notification);
  const time = formatNotificationTime(createdDate, new Date(), toIntlLocale(i18n.language));

  return (
    <li className={isRead ? "notification-row" : "notification-row notification-row--unread"}>
      <NotificationKindIcon notification={notification} size={40} />
      <div className="notification-row__text">
        <div className="notification-row__title">
          <Typography.Text strong={!isRead}>{title}</Typography.Text>
          {isRead ? null : <span className="sr-only">{t("notifications.unread")}</span>}
          <StatusTag
            label={t(`notifications.center.severities.${severity}`)}
            tone={NOTIFICATION_SEVERITY_TONES[severity]}
          />
        </div>
        <Typography.Text type="secondary">{message}</Typography.Text>
        <Typography.Text className="notification-row__meta" type="secondary">
          {[t(`notifications.center.kinds.${notificationEventType(notification)}`), time].filter(Boolean).join(", ")}
        </Typography.Text>
      </div>
      {target ? (
        <Button
          aria-label={`${t(target.labelKey)}: ${title}`}
          onClick={() => navigate(target.href)}
          type={severity === "CRITICAL" ? "primary" : "default"}
        >
          {t(target.labelKey)}
        </Button>
      ) : null}
    </li>
  );
};
