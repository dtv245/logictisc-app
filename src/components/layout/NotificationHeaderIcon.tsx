/** Chuông trên đầu trang: số tin chưa đọc, âm báo và bảng xổ xuống năm tin mới nhất. */

import { BellOutlined } from "@ant-design/icons";
import { Badge, Button, Grid, Popover, type PopoverProps } from "antd";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { NotificationPopup } from "@/components/layout/NotificationPopup";
import { useNotificationFeed } from "@/components/layout/useNotificationFeed";
import { routes } from "@/constants/routes";

export const NotificationHeaderIcon = ({
  placement = "bottomRight",
}: Pick<PopoverProps, "placement">) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const feed = useNotificationFeed();
  // Bảng xổ xuống gần rộng bằng màn điện thoại: neo giữa để antd dịch được cho vừa màn.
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
      placement={phone ? "bottom" : placement}
      rootClassName="notification-popover"
      trigger="click"
    >
      <Badge
        count={feed.isError ? 0 : feed.unreadLabel}
        offset={[-6, 6]}
        size="small"
        title={t("notifications.center.unreadCount", { unread: feed.unreadLabel })}
      >
        <Button
          ref={triggerRef}
          aria-label={t("resources.notifications")}
          aria-expanded={open}
          aria-haspopup="dialog"
          icon={<BellOutlined />}
          type="text"
        />
      </Badge>
    </Popover>
  );
};
