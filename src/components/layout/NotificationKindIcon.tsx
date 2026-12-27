import { SeverityIcon } from "@/components/ui/SeverityIcon";
import {
  NOTIFICATION_KINDS,
  NOTIFICATION_SEVERITY_TONES,
  notificationEventType,
  notificationSeverity,
} from "@/config/notificationKinds";
import type { Notification } from "@/types/notifications/notifications.types";

interface NotificationKindIconProps {
  notification: Notification;
  size: number;
}

/** Biểu tượng theo loại thông báo, màu theo mức. */
export const NotificationKindIcon = ({ notification, size }: NotificationKindIconProps) => (
  <SeverityIcon
    icon={NOTIFICATION_KINDS[notificationEventType(notification)].icon}
    size={size}
    tone={NOTIFICATION_SEVERITY_TONES[notificationSeverity(notification)]}
  />
);
