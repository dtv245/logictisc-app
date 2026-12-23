/**
 * Nút thông báo dùng chung với dấu chưa đọc, âm thanh và popover xem nhanh.
 * Hỗ trợ tải 10 thông báo ban đầu + cuộn vô hạn (infinite scroll),
 * phân cấp màu sắc theo độ quan trọng và bấm vào chuyển thẳng đến màn hình / lô hàng cần xử lý.
 */

import { Badge, Button, Popover, type PopoverProps } from "antd";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { NotificationNavIcon } from "@/components/layout/navIcons";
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
      placement={placement}
      trigger="click"
    >
      <Badge
        color="#e5484d"
        count={feed.unreadCount > 0 && !feed.isError ? feed.unreadCount : 0}
        overflowCount={99}
        size="small"
        title={t("notifications.recentUnread")}
      >
        <Button
          ref={triggerRef}
          aria-label={t("resources.notifications")}
          aria-expanded={open}
          aria-haspopup="dialog"
          className={`app-sider__notification-btn${open ? " app-sider__notification-btn--open" : ""}`}
          icon={<NotificationNavIcon />}
          type="text"
        />
      </Badge>
    </Popover>
  );
};
