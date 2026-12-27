/** Ba thẻ cuối của tab vận hành: sự cố đang mở, giấy tờ đến hạn, hoạt động gần đây. */
import { SafetyCertificateOutlined, WarningOutlined } from "@ant-design/icons";
import { theme, Timeline, Typography } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { OverviewCard } from "@/components/dashboard/OverviewCard";
import { OverviewRow } from "@/components/dashboard/OverviewRow";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { NOTIFICATION_SEVERITY_TONES, notificationSeverity } from "@/config/notificationKinds";
import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { loadShowPath, recordPath, routes } from "@/constants/routes";
import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import { EXPIRING_DAYS } from "@/hooks/dashboard/useOperationsToday";
import type { CardState, OpenIncident } from "@/types/dashboard/overview.types";
import type { DriverExpiringItemView } from "@/types/drivers/driver-profile.types";
import type { Notification } from "@/types/notifications/notifications.types";
import type { StatusTone } from "@/types/status.types";
import { statusColors } from "@/utils/statusPalette";

const SHOWN_ROWS = 4;

interface WatchCardProps<T> {
  items: readonly T[];
  state: CardState;
}

export const IncidentsCard = ({ hasMore, items, now, state }: WatchCardProps<OpenIncident> & { hasMore: boolean; now: number }) => {
  const { t } = useTranslation();
  const { recent } = useOverviewFormat();
  return (
    <OverviewCard
      empty={t("overview.incidents.empty")}
      isEmpty={items.length === 0}
      state={state}
      title={t("overview.incidents.title")}
    >
      <ul className="overview-rows">
        {items.slice(0, SHOWN_ROWS).map(({ detectedAt, id, load, reason, type }) => {
          const name = type
            ? t(`loadDetail.exceptions.types.${type}`, { defaultValue: type })
            : t("overview.incidents.other");
          return (
            <OverviewRow
              end={detectedAt ? <Typography.Text type="secondary">{recent(detectedAt, now)}</Typography.Text> : null}
              icon={<WarningOutlined />}
              key={id}
              sub={reason}
              title={
                <Link to={loadShowPath(load.id, "exceptions")}>
                  {t("overview.incidents.row", { number: load.number, type: name })}
                </Link>
              }
              tone="urgent"
            />
          );
        })}
      </ul>
      {hasMore || items.length > SHOWN_ROWS ? (
        <Link to={routes.resources.loads.list}>{t("overview.incidents.more")}</Link>
      ) : null}
    </OverviewCard>
  );
};

const expiryTone = (days: number): StatusTone => {
  if (days <= 0) return "error";
  return days <= 7 ? "urgent" : "warning";
};

export const ExpiringCard = ({ items, state }: WatchCardProps<DriverExpiringItemView>) => {
  const { t } = useTranslation();
  const { date, days } = useOverviewFormat();
  return (
    <OverviewCard
      empty={t("overview.expiring.empty", { days: EXPIRING_DAYS })}
      extra={<Link to={driverProfileRoutes.expiring}>{t("overview.trips.all")}</Link>}
      isEmpty={items.length === 0}
      state={state}
      title={t("overview.expiring.title")}
    >
      <ul className="overview-rows">
        {items.slice(0, SHOWN_ROWS).map(({ daysUntilExpiry, driverId, driverName, expiryDate, itemId, type }) => (
          <OverviewRow
            end={
              <StatusTag
                label={daysUntilExpiry <= 0
                  ? t("overview.expiring.expired")
                  : t("overview.expiring.left", { duration: days(daysUntilExpiry) })}
                tone={expiryTone(daysUntilExpiry)}
              />
            }
            icon={<SafetyCertificateOutlined />}
            key={itemId}
            sub={t("overview.expiring.sub", { date: date(expiryDate), type: t(`driverProfile.expiring.types.${type}`) })}
            title={<Link to={recordPath(routes.resources.drivers.show, driverId)}>{driverName}</Link>}
            tone={expiryTone(daysUntilExpiry)}
          />
        ))}
      </ul>
    </OverviewCard>
  );
};

export const ActivityCard = ({ items, now, state }: WatchCardProps<Notification> & { now: number }) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const { recent } = useOverviewFormat();
  return (
    <OverviewCard
      empty={t("overview.activity.empty")}
      extra={<Link to={routes.resources.notifications.list}>{t("overview.activity.all")}</Link>}
      isEmpty={items.length === 0}
      state={state}
      title={t("overview.activity.title")}
    >
      <Timeline
        className="overview-activity"
        items={items.slice(0, SHOWN_ROWS).map((notification) => ({
          children: (
            <TwoLineCell
              main={notification.title}
              sub={[recent(notification.createdDate, now), notification.message].filter(Boolean).join(", ")}
            />
          ),
          color: statusColors(NOTIFICATION_SEVERITY_TONES[notificationSeverity(notification)], token).text,
          key: notification.id,
        }))}
      />
    </OverviewCard>
  );
};
