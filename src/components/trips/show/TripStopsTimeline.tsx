import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  ClockCircleOutlined,
  DisconnectOutlined,
  EnvironmentOutlined,
  ExportOutlined,
  LockOutlined,
  NodeIndexOutlined,
  OrderedListOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { Alert, App, Button, Empty, Popconfirm, Space, Spin, Tag, Timeline, Tooltip, Typography } from "antd";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { TripAttachLoadBar } from "@/components/trips/show/TripAttachLoadBar";
import { TripStopActions } from "@/components/trips/show/TripStopActions";
import { StatusTag } from "@/components/ui/StatusTag";
import { useTmsContext } from "@/hooks/tms-flow/useTmsContext";
import { useTripEta, useTripPlanningActions } from "@/hooks/trips/useTripPlanning";
import { useTripStopActions } from "@/hooks/trips/useTripStopActions";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { apiErrorText } from "@/utils/apiErrorText";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { isLockedStop, moveStop, pickupAfterDeliveryLoads, sameOrder } from "@/utils/trips/stopReorder";
import {
  formatStopAddress,
  formatTripDuration,
  getStopStatusMeta,
  getStopTypeMeta,
  isClosedTripStatus,
} from "@/utils/trips/tripDisplay";

import styles from "./TripShowPage.module.css";

export interface TripStopsTimelineProps {
  tripId: string;
  tripStatus?: string | null;
  tripVersion?: number | null;
  onTripMutated?: () => void;
}

export const TripStopsTimeline = ({
  tripId,
  tripStatus,
  tripVersion = 0,
  onTripMutated,
}: TripStopsTimelineProps) => {
  const { t } = useTranslation();
  const { message } = App.useApp();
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
  const planning = useTripPlanningActions();
  const etaQuery = useTripEta(tripId, { enabled: Boolean(tripId) && stops.length > 0 });

  const [isAttachOpen, setIsAttachOpen] = useState(false);
  const [planningError, setPlanningError] = useState<string | null>(null);
  const [draftStops, setDraftStops] = useState<TripStopExecution[] | null>(null);

  const isTripOpen = !isClosedTripStatus(tripStatus);
  const canPlan = canExecute && isTripOpen;

  const etaByStop = useMemo(
    () => new Map((etaQuery.data?.stops ?? []).map((item) => [item.stopId, item])),
    [etaQuery.data?.stops],
  );

  const attachedLoadIds = useMemo(
    () => new Set(stops.map((s) => s.loadId).filter((id): id is string => Boolean(id))),
    [stops],
  );

  // Chỉ cho gỡ Load khi mọi điểm dừng thuộc Load đó đều chưa bắt đầu (PENDING).
  const detachableLoadIds = useMemo(() => {
    const byLoad = new Map<string, TripStopExecution[]>();
    for (const stop of stops) {
      if (!stop.loadId) continue;
      const list = byLoad.get(stop.loadId) ?? [];
      list.push(stop);
      byLoad.set(stop.loadId, list);
    }
    const result = new Set<string>();
    for (const [loadId, loadStops] of byLoad.entries()) {
      if (loadStops.every((stop) => !isLockedStop(stop))) {
        result.add(loadId);
      }
    }
    return result;
  }, [stops]);

  const rows = draftStops ?? stops;
  const invalidLoads = draftStops ? pickupAfterDeliveryLoads(draftStops) : [];

  const refreshAfterPlanning = () => {
    refetch();
    etaQuery.refetch();
    onTripMutated?.();
  };

  const handleAttachLoad = async (loadId: string): Promise<boolean> => {
    setPlanningError(null);
    try {
      await planning.attachLoad(tripId, {
        loadId,
        expectedVersion: tripVersion ?? 0,
      });
      message.success(t("trips.stops.attachLoadSuccess", "Đã gắn đơn hàng vào chuyến"));
      setIsAttachOpen(false);
      refreshAfterPlanning();
      return true;
    } catch (failure) {
      setPlanningError(
        apiErrorText(failure, t, t("trips.stops.attachLoadFailed", "Không thể gắn đơn hàng vào chuyến")),
      );
      onTripMutated?.();
      return false;
    }
  };

  const handleDetachLoad = async (loadId: string) => {
    setPlanningError(null);
    try {
      await planning.detachLoad(tripId, loadId, tripVersion ?? 0);
      message.success(t("trips.stops.detachLoadSuccess", "Đã gỡ đơn hàng khỏi chuyến"));
      refreshAfterPlanning();
    } catch (failure) {
      setPlanningError(
        apiErrorText(failure, t, t("trips.stops.detachLoadFailed", "Không thể gỡ đơn hàng khỏi chuyến")),
      );
      onTripMutated?.();
    }
  };

  const handleMoveStop = (index: number, direction: -1 | 1) => {
    const next = moveStop(rows, index, direction);
    if (next) setDraftStops(next);
  };

  const handleSaveOrder = async () => {
    if (!draftStops) return;
    setPlanningError(null);
    try {
      await planning.reorderStops(tripId, {
        stopIds: draftStops.map((stop) => stop.id),
        expectedVersion: tripVersion ?? 0,
      });
      message.success(t("trips.stops.reorderSuccess", "Đã cập nhật thứ tự điểm dừng"));
      setDraftStops(null);
      refreshAfterPlanning();
    } catch (failure) {
      setPlanningError(
        apiErrorText(failure, t, t("trips.stops.reorderFailed", "Không thể lưu thứ tự điểm dừng")),
      );
      onTripMutated?.();
    }
  };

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

  const completedStops = stops.filter(
    (s) => (s.status || "").toUpperCase() === "DEPARTED",
  ).length;
  const totalDwellMinutes = stops.reduce((sum, s) => {
    if (s.dwellMinutes !== null && s.dwellMinutes !== undefined && s.dwellMinutes >= 0) {
      return sum + s.dwellMinutes;
    }
    return sum;
  }, 0);

  // Chỉ hiện nút "Gỡ đơn" một lần trên điểm dừng đầu tiên của mỗi Load.
  const seenDetachLoadIds = new Set<string>();

  const timelineItems = rows.map((stop: TripStopExecution, index: number) => {
    const typeMeta = getStopTypeMeta(stop.type, t);
    const statusMeta = getStopStatusMeta(stop.status, t);
    const addressText = formatStopAddress(stop);
    const etaItem = etaByStop.get(stop.id);
    const locked = isLockedStop(stop);

    const canShowDetach =
      Boolean(stop.loadId) &&
      canPlan &&
      !draftStops &&
      detachableLoadIds.has(stop.loadId!) &&
      !seenDetachLoadIds.has(stop.loadId!);
    if (canShowDetach && stop.loadId) {
      seenDetachLoadIds.add(stop.loadId);
    }

    const timeCells: Array<{ key: string; label: string; value: React.ReactNode }> = [];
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

    return {
      color: statusMeta.color === "default" ? "gray" : statusMeta.color,
      children: (
        <div
          className={
            draftStops
              ? `${styles.stopCard} ${styles.stopCardReordering}`
              : styles.stopCard
          }
          data-testid={`stop-card-${stop.id}`}
        >
          <div className={styles.stopCardHeader}>
            <div className={styles.stopTitleGroup}>
              <div className={styles.stopBadgesRow}>
                <span className={styles.stopOrderBadge}>
                  #{draftStops ? index + 1 : stop.order}
                </span>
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
                {canShowDetach && stop.loadId ? (
                  <Popconfirm
                    title={t(
                      "trips.stops.detachLoadConfirm",
                      "Gỡ đơn hàng này và các điểm dừng chưa thực hiện của nó khỏi chuyến?",
                    )}
                    okText={t("trips.stops.detachLoad", "Gỡ đơn")}
                    cancelText={t("actions.cancel", "Hủy")}
                    okButtonProps={{ danger: true, loading: planning.isSubmitting }}
                    onConfirm={() => void handleDetachLoad(stop.loadId!)}
                  >
                    <Button
                      danger
                      size="small"
                      type="text"
                      icon={<DisconnectOutlined />}
                      disabled={planning.isSubmitting}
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

            {draftStops ? (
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
                      disabled={!moveStop(rows, index, -1)}
                      onClick={() => handleMoveStop(index, -1)}
                      data-testid={`trip-stop-move-up-${index}`}
                    />
                    <Button
                      size="small"
                      type="text"
                      icon={<ArrowDownOutlined />}
                      aria-label={t("trips.stops.reorderMoveDown", "Đưa xuống dưới")}
                      disabled={!moveStop(rows, index, 1)}
                      onClick={() => handleMoveStop(index, 1)}
                      data-testid={`trip-stop-move-down-${index}`}
                    />
                  </>
                )}
              </div>
            ) : (
              <TripStopActions
                stop={stop}
                onTransition={executeTransition}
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
        <Space size={12} wrap>
          <NodeIndexOutlined style={{ color: "#2563eb", fontSize: 16 }} />
          <Typography.Text strong>
            {t("trips.stops.summaryCompleted", {
              defaultValue: "Đã hoàn thành {{completed}}/{{total}} điểm dừng",
              completed: completedStops,
              total: stops.length,
            })}
          </Typography.Text>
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
        </Space>

        {canPlan ? (
          <div className={styles.stopsSummaryActions}>
            {draftStops ? (
              <>
                <Button
                  size="small"
                  onClick={() => {
                    setDraftStops(null);
                    setPlanningError(null);
                  }}
                  disabled={planning.isSubmitting}
                >
                  {t("actions.cancel", "Hủy")}
                </Button>
                <Button
                  size="small"
                  type="primary"
                  loading={planning.isSubmitting}
                  disabled={sameOrder(draftStops, stops) || invalidLoads.length > 0}
                  onClick={() => void handleSaveOrder()}
                  data-testid="trip-stop-order-save"
                >
                  {t("trips.stops.reorderSave", "Lưu thứ tự")}
                </Button>
              </>
            ) : (
              <>
                {stops.length > 1 ? (
                  <Button
                    size="small"
                    icon={<OrderedListOutlined />}
                    onClick={() => {
                      setIsAttachOpen(false);
                      setPlanningError(null);
                      setDraftStops(stops);
                    }}
                    data-testid="trip-stop-reorder-btn"
                  >
                    {t("trips.stops.reorder", "Sắp xếp thứ tự")}
                  </Button>
                ) : null}
                <Button
                  size="small"
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => {
                    setPlanningError(null);
                    setIsAttachOpen((prev) => !prev);
                  }}
                  data-testid="trip-attach-load-toggle"
                >
                  {t("trips.stops.attachLoad", "Gắn đơn hàng")}
                </Button>
              </>
            )}
          </div>
        ) : null}
      </div>

      {isAttachOpen && canPlan ? (
        <TripAttachLoadBar
          attachedLoadIds={attachedLoadIds}
          error={planningError}
          isSubmitting={planning.isSubmitting}
          onAttach={handleAttachLoad}
          onCancel={() => {
            setIsAttachOpen(false);
            setPlanningError(null);
          }}
        />
      ) : null}

      {planningError && !isAttachOpen ? (
        <Alert
          type="error"
          showIcon
          closable
          onClose={() => setPlanningError(null)}
          message={planningError}
          data-testid="trip-planning-error"
        />
      ) : null}

      {draftStops ? (
        <Alert
          type="info"
          showIcon
          message={t(
            "trips.stops.reorderHint",
            "Dùng mũi tên để đổi thứ tự các điểm chưa bắt đầu. Điểm lấy hàng phải nằm trước điểm giao của cùng đơn hàng.",
          )}
        />
      ) : null}

      {invalidLoads.length > 0 ? (
        <Alert
          type="error"
          showIcon
          message={t(
            "trips.stops.reorderInvalid",
            "Điểm lấy hàng phải đứng trước điểm giao hàng của cùng một đơn hàng.",
          )}
          data-testid="trip-stop-order-invalid"
        />
      ) : null}

      {etaQuery.data && etaQuery.data.limitations.length > 0 && !draftStops ? (
        <Alert
          type="warning"
          showIcon
          data-testid="trip-eta-limitations"
          message={etaQuery.data.limitations
            .map((code) => t(`loadShow.eta.limitations.${code}`, { defaultValue: code }))
            .join(" · ")}
        />
      ) : null}

      {stops.length === 0 ? (
        <div className={styles.sectionCard} style={{ padding: "32px 20px" }}>
          <Empty
            description={t(
              "trips.stops.empty",
              "Chưa có điểm dừng nào được ghi nhận cho chuyến này",
            )}
          />
        </div>
      ) : (
        <div className={styles.sectionCard} style={{ padding: "20px 20px 6px" }}>
          <Timeline items={timelineItems} />
        </div>
      )}
    </div>
  );
};
