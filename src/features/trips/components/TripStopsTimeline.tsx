import {
  ClockCircleOutlined,
  EnvironmentOutlined,
  ExportOutlined,
  NodeIndexOutlined,
} from "@ant-design/icons";
import { Alert, Button, Empty, Space, Spin, Tag, Timeline, Typography } from "antd";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { StatusTag } from "@/components/StatusTag";
import { formatDateTime } from "@/formatters/dateTime";
import { useTmsContext } from "@/hooks/tms-flow/useTmsContext";
import type { TripStopExecution } from "@/types/trips/trips.types";

import { useTripStopActions } from "@/features/trips/hooks/useTripStopActions";
import {
  formatTripDuration,
  formatStopAddress,
  getStopStatusMeta,
  getStopTypeMeta,
} from "@/features/trips/utils/tripDisplay";
import styles from "./redesign/TripShowPage.module.css";
import { TripStopActions } from "@/features/trips/components/TripStopActions";

export interface TripStopsTimelineProps {
  tripId: string;
}

export const TripStopsTimeline = ({ tripId }: TripStopsTimelineProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const tms = useTmsContext({ tripId });
  const {
    stops,
    isLoading,
    isError,
    error,
    refetch,
    isSubmitting,
    canExecute,
    permissionLoading,
    executeTransition,
  } = useTripStopActions(tripId);

  if (isLoading) {
    return (
      <div className={styles.sectionCard} style={{ textAlign: "center", padding: "40px 20px" }}>
        <Spin tip={t("common.loading", "Đang tải điểm dừng...")} />
      </div>
    );
  }

  if (isError) {
    return (
      <Alert
        type="error"
        action={
          <Button size="small" onClick={() => void refetch()}>
            {t("actions.retry")}
          </Button>
        }
        message={t("trips.stops.loadFailed", "Không thể tải danh sách điểm dừng")}
        description={error?.message}
        showIcon
        style={{ marginBottom: 16 }}
      />
    );
  }

  if (!stops || stops.length === 0) {
    return (
      <div className={styles.sectionCard} style={{ padding: "32px 20px" }}>
        <Empty
          description={t(
            "trips.stops.empty",
            "Chưa có điểm dừng nào được ghi nhận cho chuyến này",
          )}
        />
      </div>
    );
  }

  const completedStops = stops.filter(
    (s) => (s.status || "").toUpperCase() === "DEPARTED",
  ).length;
  const totalDwellMinutes = stops.reduce((sum, s) => {
    if (s.dwellMinutes !== null && s.dwellMinutes !== undefined && s.dwellMinutes >= 0) {
      return sum + s.dwellMinutes;
    }
    return sum;
  }, 0);

  const timelineItems = stops.map((stop: TripStopExecution) => {
    const typeMeta = getStopTypeMeta(stop.type, t);
    const statusMeta = getStopStatusMeta(stop.status, t);
    const addressText = formatStopAddress(stop);

    const timeCells: Array<{ key: string; label: string; value: string }> = [];
    if (stop.appointmentStart) {
      timeCells.push({
        key: "appointment",
        label: t("trips.stops.appointment", "Khung giờ hẹn"),
        value: `${formatDateTime(stop.appointmentStart)}${
          stop.appointmentEnd ? ` – ${formatDateTime(stop.appointmentEnd)}` : ""
        }`,
      });
    }
    if (stop.arrivedAt) {
      timeCells.push({
        key: "arrivedAt",
        label: t("trips.stops.arrivedAt", "Đến điểm lúc"),
        value: formatDateTime(stop.arrivedAt),
      });
    }
    if (stop.serviceStartedAt) {
      timeCells.push({
        key: "serviceStartedAt",
        label: t("trips.stops.serviceStartedAt", "Bắt đầu bốc/dỡ"),
        value: formatDateTime(stop.serviceStartedAt),
      });
    }
    if (stop.serviceCompletedAt) {
      timeCells.push({
        key: "serviceCompletedAt",
        label: t("trips.stops.serviceCompletedAt", "Hoàn tất bốc/dỡ"),
        value: formatDateTime(stop.serviceCompletedAt),
      });
    }
    if (stop.departedAt) {
      timeCells.push({
        key: "departedAt",
        label: t("trips.stops.departedAt", "Rời điểm lúc"),
        value: formatDateTime(stop.departedAt),
      });
    }
    if (
      stop.dwellMinutes !== null &&
      stop.dwellMinutes !== undefined &&
      stop.dwellMinutes >= 0
    ) {
      timeCells.push({
        key: "dwell",
        label: t("trips.stops.dwellTime", "Thời gian dừng"),
        value: formatTripDuration(stop.dwellMinutes, t),
      });
    }

    return {
      color: statusMeta.color === "default" ? "gray" : statusMeta.color,
      children: (
        <div
          className={styles.stopCard}
          data-testid={`stop-card-${stop.id}`}
        >
          <div className={styles.stopCardHeader}>
            <div className={styles.stopTitleGroup}>
              <div className={styles.stopBadgesRow}>
                <span className={styles.stopOrderBadge}>#{stop.order}</span>
                <Tag color={typeMeta.color} style={{ marginInlineEnd: 0 }}>
                  {typeMeta.label}
                </Tag>
                <StatusTag label={statusMeta.label} tone={statusMeta.tone} />
                {stop.loadId ? (
                  <Button
                    data-testid={`stop-load-link-${stop.id}`}
                    icon={<ExportOutlined />}
                    onClick={() =>
                      navigate(
                        tms.buildUrl("shipmentDetail", {
                          shipmentId: stop.loadId,
                        }),
                      )
                    }
                    size="small"
                    type="link"
                    style={{ paddingInline: 4 }}
                  >
                    {t("trips.stops.openLoad", {
                      defaultValue: "Xem đơn hàng",
                    })}
                  </Button>
                ) : null}
              </div>

              {addressText ? (
                <div className={styles.stopAddressRow}>
                  <EnvironmentOutlined
                    className={styles.stopAddressIcon}
                    aria-hidden="true"
                  />
                  <span>{addressText}</span>
                </div>
              ) : null}
            </div>

            <TripStopActions
              stop={stop}
              onTransition={executeTransition}
              isSubmitting={isSubmitting}
              canExecute={canExecute}
            />
          </div>

          {timeCells.length > 0 ? (
            <div className={styles.stopMetaGrid}>
              {timeCells.map((cell) => (
                <div className={styles.stopMetaItem} key={cell.key}>
                  <span className={styles.stopMetaLabel}>{cell.label}</span>
                  <span className={styles.stopMetaValue}>{cell.value}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ),
    };
  });

  return (
    <div className={styles.stopsContainer} data-testid="trip-stops-timeline">
      {!permissionLoading && !canExecute ? (
        <Alert
          type="info"
          showIcon
          message={t("forbidden.title")}
          description={t("forbidden.description")}
        />
      ) : null}

      <div className={styles.stopsSummaryBar}>
        <Space size={10} wrap>
          <NodeIndexOutlined style={{ color: "#2563eb", fontSize: 16 }} />
          <Typography.Text strong>
            {t("trips.stops.summaryCompleted", {
              defaultValue: "Đã hoàn thành {{completed}}/{{total}} điểm dừng",
              completed: completedStops,
              total: stops.length,
            })}
          </Typography.Text>
        </Space>
        {totalDwellMinutes > 0 ? (
          <Space size={6}>
            <ClockCircleOutlined style={{ color: "#64748b" }} />
            <Typography.Text type="secondary">
              {t("trips.stops.totalDwell", {
                defaultValue: "Tổng thời gian dừng",
              })}
              :{" "}
              <Typography.Text strong>
                {formatTripDuration(totalDwellMinutes, t)}
              </Typography.Text>
            </Typography.Text>
          </Space>
        ) : null}
      </div>

      <div className={styles.sectionCard} style={{ padding: "20px 20px 6px" }}>
        <Timeline items={timelineItems} />
      </div>
    </div>
  );
};
