import { Alert, Button, Divider, Empty, Flex, Space, Spin, Typography } from "antd";
import type { KeyboardEvent, RefObject } from "react";
import { useTranslation } from "react-i18next";

import { NotificationMarkAllRead } from "@/components/layout/NotificationMarkAllRead";
import { NotificationPopupList } from "@/components/layout/NotificationPopupList";
import type { NotificationFeed } from "@/components/layout/useNotificationFeed";
import { StatusTag } from "@/components/ui/StatusTag";

interface NotificationPopupProps {
  contentRef: RefObject<HTMLDivElement>;
  feed: NotificationFeed;
  /** Đóng bằng phím Escape: trả focus về nút thông báo. */
  onEscape: () => void;
  /** Mở màn hình liên quan; không có đường dẫn thì mở danh sách thông báo. */
  onOpen: (targetHref?: string) => void;
}

/** Nội dung khung xem nhanh thông báo. */
export const NotificationPopup = ({
  contentRef,
  feed,
  onEscape,
  onOpen,
}: NotificationPopupProps) => {
  const { t } = useTranslation();
  const { error, isError, isFetching, isLoading, refetch, severityCounts } = feed;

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
      aria-label={t("notifications.recent")}
      onKeyDownCapture={handleKeyDown}
      style={{ width: 380, maxWidth: "calc(100vw - 32px)" }}
    >
      <Flex align="center" justify="space-between" style={{ paddingBottom: 6 }}>
        <Space size={6} wrap>
          <Typography.Text strong>{t("notifications.recent")}</Typography.Text>
          {severityCounts.critical > 0 ? (
            <StatusTag
              label={`${severityCounts.critical} Khẩn cấp`}
              tone="error"
            />
          ) : null}
          {severityCounts.high > 0 ? (
            <StatusTag
              label={`${severityCounts.high} Quan trọng`}
              tone="warning"
            />
          ) : null}
        </Space>
        {feed.unreadCount > 0 && <NotificationMarkAllRead />}
      </Flex>
      <Typography.Text
        type="secondary"
        style={{ display: "block", fontSize: 12, marginBottom: 8 }}
      >
        {t("notifications.recentUnreadScope")}
      </Typography.Text>
      <Divider style={{ margin: "4px 0 8px 0" }} />
      {isLoading ? (
        <div style={{ padding: "24px 0", textAlign: "center" }}>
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
      ) : feed.triagedNotifications.length === 0 ? (
        <Empty
          description={t("notifications.empty")}
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      ) : (
        <NotificationPopupList feed={feed} onOpen={onOpen} />
      )}
      <Divider style={{ margin: "8px 0 4px 0" }} />
      <Button block onClick={() => onOpen()} type="link">
        {t("notifications.viewAll")}
      </Button>
    </div>
  );
};
