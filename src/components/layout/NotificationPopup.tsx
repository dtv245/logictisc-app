import { Alert, Button, Empty, Flex, Spin, Typography } from "antd";
import type { KeyboardEvent, RefObject } from "react";
import { useTranslation } from "react-i18next";

import { NotificationMarkAllRead } from "@/components/layout/NotificationMarkAllRead";
import { NotificationPopupItem } from "@/components/layout/NotificationPopupItem";
import type { NotificationFeed } from "@/components/layout/useNotificationFeed";
import { useNotificationTarget } from "@/components/layout/useNotificationTarget";
import "./NotificationPopup.scss";

interface NotificationPopupProps {
  contentRef: RefObject<HTMLDivElement>;
  feed: NotificationFeed;
  /** Đóng bằng phím Escape: trả focus về nút thông báo. */
  onEscape: () => void;
  /** Mở màn hình liên quan; không có đường dẫn thì mở trang Thông báo. */
  onOpen: (targetHref?: string) => void;
}

/** Bảng xổ xuống của chuông: năm tin mới nhất. */
export const NotificationPopup = ({
  contentRef,
  feed,
  onEscape,
  onOpen,
}: NotificationPopupProps) => {
  const { t } = useTranslation();
  const targetOf = useNotificationTarget();
  const { error, isError, isFetching, isLoading, latest, refetch } = feed;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    onEscape();
  };

  return (
    <div
      ref={contentRef}
      role="dialog"
      aria-label={t("resources.notifications")}
      className="notification-popup"
      onKeyDownCapture={handleKeyDown}
    >
      <Flex align="center" className="notification-popup__header" justify="space-between">
        <Typography.Text strong>{t("resources.notifications")}</Typography.Text>
        {feed.unreadLabel !== 0 && !isError ? <NotificationMarkAllRead buttonType="link" /> : null}
      </Flex>
      {isLoading ? (
        <div className="notification-popup__state">
          <Spin />
        </div>
      ) : isError ? (
        <Alert
          type="error"
          message={error?.message ?? t("queryError.description")}
          action={
            <Button disabled={isFetching} onClick={() => void refetch()}>
              {t("actions.retry")}
            </Button>
          }
        />
      ) : latest.length === 0 ? (
        <Empty
          description={t("notifications.empty")}
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      ) : (
        <ul className="notification-popup__list">
          {latest.map((notification) => (
            <li key={notification.id}>
              <NotificationPopupItem
                notification={notification}
                onOpen={() => onOpen(targetOf(notification)?.href)}
              />
            </li>
          ))}
        </ul>
      )}
      <Button block onClick={() => onOpen()} type="text">
        {t("notifications.viewAll")}
      </Button>
    </div>
  );
};
