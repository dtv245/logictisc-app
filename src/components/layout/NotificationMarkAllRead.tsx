/** Đánh dấu đọc hết các thông báo của chính người đang đăng nhập, có hỏi lại vì không hoàn tác được. */
import type { ButtonProps } from "antd";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { useNotificationActions } from "@/hooks/notifications/useNotificationActions";

export function NotificationMarkAllRead({ buttonType }: { buttonType?: ButtonProps["type"] }) {
  const { t } = useTranslation();
  const actions = useNotificationActions();
  if (!actions.canMarkAllRead) return null;

  const label = t("notifications.markAllAsRead");
  return (
    <ConfirmActionModal
      buttonType={buttonType}
      description={t("notifications.markConfirm")}
      disabled={actions.pending}
      onConfirm={actions.markAllRead}
      title={label}
      triggerAriaLabel={label}
      triggerLabel={<><Check aria-hidden /> {label}</>}
    />
  );
}
