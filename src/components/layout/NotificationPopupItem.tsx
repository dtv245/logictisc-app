import { Badge, Typography } from "antd";
import { useId } from "react";
import { useTranslation } from "react-i18next";

import { NotificationKindIcon } from "@/components/layout/NotificationKindIcon";
import type { Notification } from "@/types/notifications/notifications.types";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { formatNotificationTime } from "@/utils/notifications/notificationTime";

interface NotificationPopupItemProps {
  notification: Notification;
  onOpen: () => void;
}

/** Một dòng trong bảng xổ xuống của chuông; cả dòng là một nút. */
export const NotificationPopupItem = ({ notification, onOpen }: NotificationPopupItemProps) => {
  const { i18n, t } = useTranslation();
  const detailId = useId();
  const { createdDate, isRead, message, title } = notification;

  return (
    <button
      type="button"
      aria-describedby={detailId}
      aria-label={`${title} (${t(isRead ? "notifications.read" : "notifications.unread")})`}
      className="notification-popup__item"
      onClick={onOpen}
    >
      <NotificationKindIcon notification={notification} size={32} />
      <span className="notification-popup__text" id={detailId}>
        <Typography.Text strong={!isRead}>{title}</Typography.Text>
        <Typography.Text type="secondary">{message}</Typography.Text>
        <Typography.Text className="notification-popup__time" type="secondary">
          {formatNotificationTime(createdDate, new Date(), toIntlLocale(i18n.language))}
        </Typography.Text>
      </span>
      {isRead ? null : <Badge status="processing" />}
    </button>
  );
};
