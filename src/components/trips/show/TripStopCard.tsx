/** Một điểm dừng trong danh sách: việc gì, ở đâu, giờ dự kiến hoặc giờ thật, và trạng thái. */
import { ArrowDownOutlined, ArrowUpOutlined, DisconnectOutlined, LockOutlined } from "@ant-design/icons";
import { Button, Popconfirm, Tooltip, Typography } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { StatusTag } from "@/components/ui/StatusTag";
import type { Load } from "@/types/loads/load.types";
import type { StopEta } from "@/types/trips/tripPlanning.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { formatTimeAndDay } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { lbsToKg } from "@/utils/loads/loadUnits";
import { isLockedStop } from "@/utils/trips/stopReorder";
import { formatStopAddress, getStopStatusMeta, getStopTypeMeta } from "@/utils/trips/tripDisplay";

import styles from "./TripShowPage.module.css";

interface TripStopTitleProps {
  load?: Load;
  loadPath?: string;
  stop: TripStopExecution;
}

export const TripStopTitle = ({ load, loadPath, stop }: TripStopTitleProps) => {
  const { t } = useTranslation();
  return (
    <Typography.Text strong>
      {getStopTypeMeta(stop.type, t).label}
      {loadPath ? (
        <>
          {" · "}
          <Link data-testid={`stop-load-link-${stop.id}`} to={loadPath}>
            {load?.number == null
              ? t("trips.stops.openLoad", "Xem đơn hàng")
              : t("tripDetail.stops.load", { number: load.number })}
          </Link>
        </>
      ) : null}
    </Typography.Text>
  );
};

/** "Dự kiến 14:00 24/12, hẹn 14:00 24/12"; đã đến thì là giờ thật. */
const useStopTimes = (stop: TripStopExecution, eta?: StopEta) => {
  const { i18n, t } = useTranslation();
  const time = (value: string) => formatTimeAndDay(value, toIntlLocale(i18n.language));
  const appointment = stop.appointmentEnd ?? stop.appointmentStart;

  if (stop.arrivedAt) {
    return [
      t("tripDetail.stops.arrived", { time: time(stop.arrivedAt) }),
      stop.departedAt
        ? t("tripDetail.stops.departed", { time: time(stop.departedAt) })
        : appointment && t("tripDetail.stops.appointment", { time: time(appointment) }),
    ].filter(Boolean).join(", ");
  }
  return [
    eta?.eta && t("tripDetail.stops.eta", { time: time(eta.eta) }),
    appointment && t("tripDetail.stops.appointment", { time: time(appointment) }),
  ].filter(Boolean).join(", ") || "—";
};

export interface TripStopDetailsProps {
  canDetach: boolean;
  canMoveDown: boolean;
  canMoveUp: boolean;
  eta?: StopEta;
  index: number;
  isPlanning: boolean;
  isReordering: boolean;
  load?: Load;
  onDetach: (loadId: string) => void;
  onMove: (direction: -1 | 1) => void;
  stop: TripStopExecution;
}

export const TripStopDetails = ({
  canDetach,
  canMoveDown,
  canMoveUp,
  eta,
  index,
  isPlanning,
  isReordering,
  load,
  onDetach,
  onMove,
  stop,
}: TripStopDetailsProps) => {
  const { i18n, t } = useTranslation();
  const times = useStopTimes(stop, eta);
  const status = getStopStatusMeta(stop.status, t);
  const lockedText = t("trips.stops.reorderLocked", "Điểm đã bắt đầu, không thể đổi vị trí");

  const controls = () => {
    if (!isReordering) return <StatusTag label={status.label} tone={status.tone} />;
    if (isLockedStop(stop)) {
      return (
        <Tooltip title={lockedText}>
          <LockOutlined aria-label={lockedText} />
        </Tooltip>
      );
    }
    return (
      <>
        <Button
          aria-label={t("trips.stops.reorderMoveUp", "Đưa lên trên")}
          data-testid={`trip-stop-move-up-${index}`}
          disabled={!canMoveUp}
          icon={<ArrowUpOutlined />}
          onClick={() => onMove(-1)}
          type="text"
        />
        <Button
          aria-label={t("trips.stops.reorderMoveDown", "Đưa xuống dưới")}
          data-testid={`trip-stop-move-down-${index}`}
          disabled={!canMoveDown}
          icon={<ArrowDownOutlined />}
          onClick={() => onMove(1)}
          type="text"
        />
      </>
    );
  };

  return (
    <div className={styles.stopRow} data-testid={`stop-card-${stop.id}`}>
      <div>
        <div>{formatStopAddress(stop) || "—"}</div>
        {load?.weightLbs ? (
          <Typography.Text className={styles.stopNote} type="secondary">
            {`${lbsToKg(Number(load.weightLbs)).toLocaleString(toIntlLocale(i18n.language), { maximumFractionDigits: 0 })} kg`}
          </Typography.Text>
        ) : null}
        {canDetach && stop.loadId ? (
          <Popconfirm
            cancelText={t("actions.cancel", "Hủy")}
            okButtonProps={{ danger: true, loading: isPlanning }}
            okText={t("trips.stops.detachLoad", "Gỡ đơn")}
            onConfirm={() => onDetach(stop.loadId!)}
            title={t(
              "trips.stops.detachLoadConfirm",
              "Gỡ đơn hàng này và các điểm dừng chưa thực hiện của nó khỏi chuyến?",
            )}
          >
            <Button
              className={styles.stopDetach}
              danger
              data-testid={`stop-detach-load-${stop.loadId}`}
              disabled={isPlanning}
              icon={<DisconnectOutlined />}
              size="small"
              type="link"
            >
              {t("trips.stops.detachLoad", "Gỡ đơn")}
            </Button>
          </Popconfirm>
        ) : null}
      </div>
      <Typography.Text type="secondary">{times}</Typography.Text>
      <div className={styles.stopStatus}>
        {!stop.arrivedAt && eta?.lateMinutes != null && eta.lateMinutes > 0 && !isReordering ? (
          <StatusTag label={t("tripList.late", { minutes: eta.lateMinutes })} tone="error" />
        ) : null}
        {controls()}
      </div>
    </div>
  );
};
