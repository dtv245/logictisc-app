/** Chuông ở đáy menu trái: số tin chưa đọc và khung năm tin mới nhất. */

import { Badge, Button, Grid, Popover, Tooltip, type PopoverProps } from "antd";
import { Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { NotificationPopup } from "@/components/layout/NotificationPopup";
import type { NotificationFeed } from "@/components/layout/useNotificationFeed";
import { routes } from "@/constants/routes";

interface NotificationHeaderIconProps {
  feed: NotificationFeed;
  /** Gọi khi người dùng mở một tin, để đóng menu trên màn hẹp. */
  onNavigate?: () => void;
  placement?: PopoverProps["placement"];
  /** Hiện chữ "Thông báo" cạnh chuông. */
  showLabel?: boolean;
}

export const NotificationHeaderIcon = ({
  feed,
  onNavigate,
  placement = "rightBottom",
  showLabel = false,
}: NotificationHeaderIconProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  // Khung tin gần rộng bằng màn điện thoại: neo giữa để antd dịch được cho vừa màn.
  const phone = Grid.useBreakpoint().md === false;

  // Đặt ở đây vì Popover giữ nguyên nội dung khi đóng: effect bên trong sẽ không chạy lại ở lần mở sau.
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      contentRef.current
        ?.querySelector<HTMLElement>(
          'button:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])',
        )
        ?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  if (!feed.canView) return null;

  const handleOpenTarget = (targetHref?: string) => {
    // Runtime has no per-notification mark-read endpoint. Navigation never fakes a persisted read.
    setOpen(false);
    onNavigate?.();
    navigate(targetHref || routes.resources.notifications.list);
  };
  const handleEscape = () => {
    setOpen(false);
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  };

  return (
    <Popover
      content={
        <NotificationPopup
          contentRef={contentRef}
          feed={feed}
          onEscape={handleEscape}
          onOpen={handleOpenTarget}
        />
      }
      onOpenChange={setOpen}
      open={open}
      placement={phone ? "top" : placement}
      rootClassName="notification-popover"
      trigger="click"
    >
      <Tooltip open={open ? false : undefined} placement="right" title={showLabel ? undefined : t("resources.notifications")}>
        <Badge
          className="app-sider__action"
          count={feed.isError ? 0 : feed.unreadLabel}
          offset={showLabel ? [-18, 20] : [-8, 8]}
          size="small"
          title={t("notifications.center.unreadCount", { unread: feed.unreadLabel })}
        >
          <Button
            ref={triggerRef}
            aria-label={t("resources.notifications")}
            aria-expanded={open}
            aria-haspopup="dialog"
            icon={<Bell />}
            type="text"
          >
            {showLabel ? t("resources.notifications") : null}
          </Button>
        </Badge>
      </Tooltip>
    </Popover>
  );
};
