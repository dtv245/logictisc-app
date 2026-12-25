/** Trang Thông báo (`/notifications`, M-14). */
import { useTranslation } from "react-i18next";

import { NotificationMarkAllRead } from "@/components/layout/NotificationMarkAllRead";
import { NotificationGroupMenu } from "@/components/notifications/NotificationGroupMenu";
import { NotificationListCard } from "@/components/notifications/NotificationListCard";
import { NotificationSeverityGuide } from "@/components/notifications/NotificationSeverityGuide";
import { PageHeader } from "@/components/ui/PageHeader";
import { useNotificationCenter } from "@/hooks/notifications/useNotificationCenter";
import "./NotificationList.scss";

export const NotificationList = () => {
  const { t } = useTranslation();
  const center = useNotificationCenter();

  return (
    <div className="resource-list-page">
      <PageHeader
        description={
          center.query.isSuccess
            ? t("notifications.center.unreadCount", { unread: center.unreadLabel })
            : undefined
        }
        extra={<NotificationMarkAllRead />}
        showTitle
        title={t("resources.notifications")}
      />
      <div className="notification-center">
        <NotificationGroupMenu center={center} />
        <NotificationListCard center={center} />
        <NotificationSeverityGuide />
      </div>
    </div>
  );
};
