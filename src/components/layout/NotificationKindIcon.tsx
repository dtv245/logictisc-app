import { theme } from "antd";

import {
  NOTIFICATION_KINDS,
  NOTIFICATION_SEVERITY_TONES,
  notificationEventType,
  notificationSeverity,
} from "@/config/notificationKinds";
import type { Notification } from "@/types/notifications/notifications.types";
import { statusColors } from "@/utils/statusPalette";

interface NotificationKindIconProps {
  notification: Notification;
  size: number;
}

/** Ô vuông có biểu tượng theo loại và màu theo mức; chỉ để nhìn, chữ bên cạnh đã nói đủ. */
export const NotificationKindIcon = ({ notification, size }: NotificationKindIconProps) => {
  const { token } = theme.useToken();
  const colors = statusColors(NOTIFICATION_SEVERITY_TONES[notificationSeverity(notification)], token);

  return (
    <span
      aria-hidden
      style={{
        display: "inline-flex",
        flex: "none",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        color: colors.text,
        fontSize: size / 2,
        background: colors.background,
        border: `1px solid ${colors.border}`,
        borderRadius: token.borderRadiusLG,
      }}
    >
      {NOTIFICATION_KINDS[notificationEventType(notification)].icon}
    </span>
  );
};
