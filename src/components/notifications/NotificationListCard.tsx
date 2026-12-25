import { Badge, Pagination, Select, Spin, Tabs, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { RefreshButton } from "@/components/crud/RefreshButton";
import { useNotificationTarget } from "@/components/layout/useNotificationTarget";
import { NotificationRow } from "@/components/notifications/NotificationRow";
import { EmptyState } from "@/components/ui/EmptyState";
import { QueryErrorState } from "@/components/ui/ErrorStates";
import { NOTIFICATION_SEVERITIES } from "@/config/notificationKinds";
import type { NotificationCenter } from "@/hooks/notifications/useNotificationCenter";
import type { NotificationSeverity } from "@/types/notifications/notifications.types";
import { isToday } from "@/utils/notifications/notificationTime";

/** Thẻ danh sách: tab đã đọc hay chưa, lọc theo mức, các tin xếp theo ngày. */
export const NotificationListCard = ({ center }: { center: NotificationCenter }) => {
  const { t } = useTranslation();
  const targetOf = useNotificationTarget();
  const { query, visible } = center;

  const now = new Date();
  const days = [
    { key: "today", items: visible.filter((item) => isToday(item.createdDate, now)) },
    { key: "earlier", items: visible.filter((item) => !isToday(item.createdDate, now)) },
  ].filter(({ items }) => items.length > 0);

  const list = () => {
    if (query.isError) {
      return (
        <QueryErrorState
          description={query.error.message}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      );
    }
    if (query.isLoading) {
      return <div className="notification-center__state"><Spin /></div>;
    }
    if (days.length === 0) {
      return (
        <EmptyState
          isFiltered={center.isFiltered}
          onResetFilters={center.resetFilters}
        />
      );
    }
    return days.map(({ key, items }) => (
      <section aria-labelledby={`notification-day-${key}`} key={key}>
        <h3 className="notification-center__day" id={`notification-day-${key}`}>
          {t(`notifications.center.days.${key}`)}
        </h3>
        <ul className="notification-center__rows">
          {items.map((item) => (
            <NotificationRow key={item.id} notification={item} target={targetOf(item)} />
          ))}
        </ul>
      </section>
    ));
  };

  return (
    <div className="resource-list-card notification-center__list">
      <Tabs
        activeKey={center.unreadOnly ? "unread" : "all"}
        aria-label={t("notifications.center.tabsLabel")}
        className="resource-list-tabs"
        items={[
          { key: "all", label: t("notifications.center.tabs.all") },
          {
            key: "unread",
            label: (
              <>
                {t("notifications.center.tabs.unread")}{" "}
                <Badge count={center.unreadLabel} size="small" />
              </>
            ),
          },
        ]}
        onChange={(key) => center.setUnreadOnly(key === "unread")}
        tabBarExtraContent={
          <>
            <Select<NotificationSeverity | "any">
              aria-label={t("notifications.center.severityFilter")}
              onChange={(value) => center.setSeverity(value === "any" ? undefined : value)}
              options={[
                { value: "any", label: t("notifications.center.anySeverity") },
                ...NOTIFICATION_SEVERITIES.map((value) => ({
                  value,
                  label: t(`notifications.center.severities.${value}`),
                })),
              ]}
              popupMatchSelectWidth={false}
              size="small"
              value={center.severity ?? "any"}
            />
            <RefreshButton isFetching={query.isFetching} onClick={() => void query.refetch()} />
          </>
        }
      />
      {list()}
      {center.total > center.pageSize && !query.isError ? (
        <div className="notification-center__footer">
          <Typography.Text type="secondary">
            {t("notifications.center.pageScope", { count: center.loadedCount })}
          </Typography.Text>
          <Pagination
            current={center.current}
            onChange={(page) => center.setCurrent(page)}
            pageSize={center.pageSize}
            showSizeChanger={false}
            total={center.total}
          />
        </div>
      ) : null}
    </div>
  );
};
