import { Alert, App, Button, Empty, Spin, theme, Timeline } from "antd";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { TripAttachLoadBar } from "@/components/trips/show/TripAttachLoadBar";
import { TripStopCard } from "@/components/trips/show/TripStopCard";
import { TripStopsToolbar } from "@/components/trips/show/TripStopsToolbar";
import { useTmsContext } from "@/hooks/tms-flow/useTmsContext";
import { useTripEta, useTripPlanningActions } from "@/hooks/trips/useTripPlanning";
import { useTripStopActions } from "@/hooks/trips/useTripStopActions";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { apiErrorText } from "@/utils/apiErrorText";
import { isLockedStop, moveStop, pickupAfterDeliveryLoads, sameOrder } from "@/utils/trips/stopReorder";
import { statusColors } from "@/utils/statusPalette";
import { getStopStatusMeta, isClosedTripStatus } from "@/utils/trips/tripDisplay";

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
  const { token } = theme.useToken();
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
    const statusMeta = getStopStatusMeta(stop.status, t);
    const canShowDetach =
      Boolean(stop.loadId) &&
      canPlan &&
      !draftStops &&
      detachableLoadIds.has(stop.loadId!) &&
      !seenDetachLoadIds.has(stop.loadId!);
    if (canShowDetach && stop.loadId) {
      seenDetachLoadIds.add(stop.loadId);
    }

    return {
      color: statusColors(statusMeta.tone, token).text,
      children: (
        <TripStopCard
          stop={stop}
          index={index}
          etaItem={etaByStop.get(stop.id)}
          isReordering={draftStops !== null}
          canMoveUp={Boolean(moveStop(rows, index, -1))}
          canMoveDown={Boolean(moveStop(rows, index, 1))}
          onMove={(direction) => handleMoveStop(index, direction)}
          canDetach={canShowDetach}
          isPlanning={planning.isSubmitting}
          onDetach={(loadId) => void handleDetachLoad(loadId)}
          onOpenLoad={(loadId) => navigate(tms.buildUrl("shipmentDetail", { shipmentId: loadId }))}
          canExecute={canExecute}
          isSubmitting={isSubmitting}
          onTransition={executeTransition}
        />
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

      <TripStopsToolbar
        stopCount={stops.length}
        completedCount={completedStops}
        totalDwellMinutes={totalDwellMinutes}
        canPlan={canPlan}
        isPlanning={planning.isSubmitting}
        isReordering={draftStops !== null}
        canSaveOrder={draftStops !== null && !sameOrder(draftStops, stops) && invalidLoads.length === 0}
        onStartReorder={() => {
          setIsAttachOpen(false);
          setPlanningError(null);
          setDraftStops(stops);
        }}
        onCancelReorder={() => {
          setDraftStops(null);
          setPlanningError(null);
        }}
        onSaveOrder={() => void handleSaveOrder()}
        onToggleAttach={() => {
          setPlanningError(null);
          setIsAttachOpen((prev) => !prev);
        }}
      />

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
