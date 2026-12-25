import { Button, Spin } from "antd";
import type { UIEvent, WheelEvent } from "react";

import { NotificationPopupItem } from "@/components/layout/NotificationPopupItem";
import type { NotificationFeed } from "@/components/layout/useNotificationFeed";

const SCROLL_THRESHOLD_PX = 80;

interface NotificationPopupListProps {
  feed: NotificationFeed;
  onOpen: (targetHref?: string) => void;
}

/** Danh sách cuộn được; gần tới đáy thì tải trang tiếp theo. */
export const NotificationPopupList = ({
  feed: { hasNextPage, isLoadingMore, loadMore, triagedNotifications },
  onOpen,
}: NotificationPopupListProps) => {
  const loadMoreNearBottom = (target: HTMLDivElement) => {
    const remaining =
      target.scrollHeight - target.scrollTop - target.clientHeight;
    if (remaining <= SCROLL_THRESHOLD_PX) {
      void loadMore();
    }
  };
  const handleScroll = (event: UIEvent<HTMLDivElement>) =>
    loadMoreNearBottom(event.currentTarget);
  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (event.deltaY > 0) loadMoreNearBottom(event.currentTarget);
  };

  return (
    <div
      data-testid="notification-popup-list"
      onScroll={handleScroll}
      onWheel={handleWheel}
      style={{
        maxHeight: 420,
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        paddingRight: 2,
      }}
    >
      {triagedNotifications.map((triaged) => (
        <NotificationPopupItem
          key={triaged.notification.id}
          triaged={triaged}
          onOpen={onOpen}
        />
      ))}

      {isLoadingMore ? (
        <div
          data-testid="notification-popup-loading-more"
          style={{
            padding: "8px 0",
            textAlign: "center",
            fontSize: 12,
            color: "#64748b",
          }}
        >
          <Spin size="small" />{" "}
          <span style={{ marginLeft: 6 }}>Đang tải thêm thông báo…</span>
        </div>
      ) : hasNextPage ? (
        <Button
          type="text"
          size="small"
          data-testid="notification-popup-load-more"
          onClick={() => void loadMore()}
          style={{ fontSize: 12, color: "#64748b" }}
        >
          Kéo xuống để tải thêm thông báo
        </Button>
      ) : null}
    </div>
  );
};
