/** Một điểm dừng trên timeline của chuyến: loại, trạng thái, địa chỉ, các mốc giờ và nút thao tác. */
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DisconnectOutlined,
  EnvironmentOutlined,
  ExportOutlined,
  LockOutlined,
} from "@ant-design/icons";
import { Button, Popconfirm, Tag, Tooltip, Typography } from "antd";
import type { TFunction } from "i18next";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { TripStopActions, type TripStopActionsProps } from "@/components/trips/show/TripStopActions";
import { StatusTag } from "@/components/ui/StatusTag";
import type { TripEtaView } from "@/types/trips/tripPlanning.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { isLockedStop } from "@/utils/trips/stopReorder";
import { formatStopAddress, formatTripDuration, getStopStatusMeta, getStopTypeMeta } from "@/utils/trips/tripDisplay";

import styles from "./TripShowPage.module.css";

type StopEta = TripEtaView["stops"][number];

const stopTimeCells = (stop: TripStopExecution, etaItem: StopEta | undefined, t: TFunction) => {
  const timeCells: Array<{ key: string; label: string; value: ReactNode }> = [];
  if (stop.appointmentStart) {
    timeCells.push({
      key: "appointment",
      label: t("trips.stops.appointment", "Khung giờ hẹn"),
      value: `${formatDateTime(stop.appointmentStart)}${
        stop.appointmentEnd ? ` – ${formatDateTime(stop.appointmentEnd)}` : ""
      }`,
    });
  }
  if (etaItem) {
    timeCells.push({
      key: "eta",
      label: t("trips.stops.eta", "Dự kiến đến (ETA)"),
      value: etaItem.eta ? (
        <span className={styles.etaRow}>
          <span>{formatDateTime(etaItem.eta)}</span>
          <Typography.Text type="secondary" style={{ fontSize: 12, fontWeight: 400 }}>
            ({t(`loadShow.eta.sources.${etaItem.etaSource}`, { defaultValue: etaItem.etaSource })})
          </Typography.Text>
          {etaItem.lateMinutes != null && etaItem.lateMinutes > 0 ? (
            <Tag color="error" style={{ marginInlineEnd: 0 }}>
              {t("trips.stops.etaLate", {
                minutes: etaItem.lateMinutes,
                defaultValue: "Trễ {{minutes}} phút",
              })}
            </Tag>
          ) : null}
        </span>
      ) : (
        <Typography.Text type="secondary" style={{ fontWeight: 400 }}>
          {t(`loadShow.eta.sources.${etaItem.etaSource}`, { defaultValue: etaItem.etaSource })}
        </Typography.Text>
      ),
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
  return timeCells;
};

export interface TripStopCardProps {
  stop: TripStopExecution;
  index: number;
  etaItem?: StopEta;
  isReordering: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMove: (direction: -1 | 1) => void;
  canDetach: boolean;
  isPlanning: boolean;
  onDetach: (loadId: string) => void;
  onOpenLoad: (loadId: string) => void;
  canExecute: boolean;
  isSubmitting: boolean;
  onTransition: TripStopActionsProps["onTransition"];
}

export const TripStopCard = ({
  stop,
  index,
  etaItem,
  isReordering,
  canMoveUp,
  canMoveDown,
  onMove,
  canDetach,
  isPlanning,
  onDetach,
  onOpenLoad,
  canExecute,
  isSubmitting,
  onTransition,
}: TripStopCardProps) => {
  const { t } = useTranslation();
  const typeMeta = getStopTypeMeta(stop.type, t);
  const statusMeta = getStopStatusMeta(stop.status, t);
  const addressText = formatStopAddress(stop);
  const locked = isLockedStop(stop);
  const timeCells = stopTimeCells(stop, etaItem, t);

  return (
    <div
      className={
        isReordering
          ? `${styles.stopCard} ${styles.stopCardReordering}`
          : styles.stopCard
      }
      data-testid={`stop-card-${stop.id}`}
    >
      <div className={styles.stopCardHeader}>
        <div className={styles.stopTitleGroup}>
          <div className={styles.stopBadgesRow}>
            <span className={styles.stopOrderBadge}>
              #{isReordering ? index + 1 : stop.order}
            </span>
            <Tag color={typeMeta.color} style={{ marginInlineEnd: 0 }}>
              {typeMeta.label}
            </Tag>
            <StatusTag label={statusMeta.label} tone={statusMeta.tone} />
            {stop.loadId ? (
              <Button
                data-testid={`stop-load-link-${stop.id}`}
                icon={<ExportOutlined />}
                onClick={() => onOpenLoad(stop.loadId!)}
                size="small"
                type="link"
                style={{ paddingInline: 4 }}
              >
                {t("trips.stops.openLoad", {
                  defaultValue: "Xem đơn hàng",
                })}
              </Button>
            ) : null}
            {canDetach && stop.loadId ? (
              <Popconfirm
                title={t(
                  "trips.stops.detachLoadConfirm",
                  "Gỡ đơn hàng này và các điểm dừng chưa thực hiện của nó khỏi chuyến?",
                )}
                okText={t("trips.stops.detachLoad", "Gỡ đơn")}
                cancelText={t("actions.cancel", "Hủy")}
                okButtonProps={{ danger: true, loading: isPlanning }}
                onConfirm={() => onDetach(stop.loadId!)}
              >
                <Button
                  danger
                  size="small"
                  type="text"
                  icon={<DisconnectOutlined />}
                  disabled={isPlanning}
                  data-testid={`stop-detach-load-${stop.loadId}`}
                >
                  {t("trips.stops.detachLoad", "Gỡ đơn")}
                </Button>
              </Popconfirm>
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

        {isReordering ? (
          <div className={styles.reorderControls}>
            {locked ? (
              <Tooltip title={t("trips.stops.reorderLocked", "Điểm đã bắt đầu, không thể đổi vị trí")}>
                <LockOutlined
                  style={{ padding: "4px 6px", color: "#64748b" }}
                  aria-label={t("trips.stops.reorderLocked", "Điểm đã bắt đầu, không thể đổi vị trí")}
                />
              </Tooltip>
            ) : (
              <>
                <Button
                  size="small"
                  type="text"
                  icon={<ArrowUpOutlined />}
                  aria-label={t("trips.stops.reorderMoveUp", "Đưa lên trên")}
                  disabled={!canMoveUp}
                  onClick={() => onMove(-1)}
                  data-testid={`trip-stop-move-up-${index}`}
                />
                <Button
                  size="small"
                  type="text"
                  icon={<ArrowDownOutlined />}
                  aria-label={t("trips.stops.reorderMoveDown", "Đưa xuống dưới")}
                  disabled={!canMoveDown}
                  onClick={() => onMove(1)}
                  data-testid={`trip-stop-move-down-${index}`}
                />
              </>
            )}
          </div>
        ) : (
          <TripStopActions
            stop={stop}
            onTransition={onTransition}
            isSubmitting={isSubmitting}
            canExecute={canExecute}
          />
        )}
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
  );
};
