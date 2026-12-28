import { OrderedListOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, App, Button, Card, Empty, Flex, Skeleton, Steps, Typography } from "antd";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { TripAttachLoadBar } from "@/components/trips/show/TripAttachLoadBar";
import { TripStopDetails, TripStopTitle } from "@/components/trips/show/TripStopCard";
import { useTmsContext } from "@/hooks/tms-flow/useTmsContext";
import { useTripEta, useTripPlanningActions } from "@/hooks/trips/useTripPlanning";
import { useTripStopActions } from "@/hooks/trips/useTripStopActions";
import type { Load } from "@/types/loads/load.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { isLockedStop, moveStop, pickupAfterDeliveryLoads, sameOrder } from "@/utils/trips/stopReorder";
import { isClosedTripStatus } from "@/utils/trips/tripDisplay";
import { nextStopAction } from "@/utils/trips/tripProgress";

export interface TripStopsTimelineProps {
  /** Đơn hàng của chuyến, để hiện số đơn và khối lượng ở từng điểm. */
  loads?: readonly Load[];
  tripId: string;
  tripStatus?: string | null;
  tripVersion?: number | null;
  onTripMutated?: () => void;
}

const NO_LOADS: readonly Load[] = [];

export const TripStopsTimeline = ({
  loads = NO_LOADS,
  tripId,
  tripStatus,
  tripVersion = 0,
  onTripMutated,
}: TripStopsTimelineProps) => {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const tms = useTmsContext({ tripId });
  const {
    stops,
    isLoading,
    isError,
    error,
    refetch,
    canExecute,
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

  const loadById = useMemo(() => new Map(loads.map((load) => [String(load.id), load])), [loads]);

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

  const isReordering = draftStops !== null;
  const currentStop = rows.find((stop) => nextStopAction(stop));
  // Nút "Gỡ đơn" chỉ hiện một lần, ở điểm dừng đầu tiên của mỗi đơn.
  const firstStopOfLoad = new Map<string, string>();
  for (const stop of rows) {
    if (stop.loadId && !firstStopOfLoad.has(stop.loadId)) firstStopOfLoad.set(stop.loadId, stop.id);
  }

  const items = rows.map((stop, index) => {
    const load = stop.loadId ? loadById.get(stop.loadId) : undefined;
    return {
      key: stop.id,
      status: nextStopAction(stop)
        ? stop === currentStop && isTripOpen
          ? ("process" as const)
          : ("wait" as const)
        : ("finish" as const),
      title: (
        <TripStopTitle
          load={load}
          loadPath={
            stop.loadId ? tms.buildUrl("shipmentDetail", { shipmentId: stop.loadId }) : undefined
          }
          stop={stop}
        />
      ),
      description: (
        <TripStopDetails
          canDetach={
            Boolean(stop.loadId)
            && canPlan
            && !isReordering
            && detachableLoadIds.has(stop.loadId!)
            && firstStopOfLoad.get(stop.loadId!) === stop.id
          }
          canMoveDown={Boolean(moveStop(rows, index, 1))}
          canMoveUp={Boolean(moveStop(rows, index, -1))}
          eta={etaByStop.get(stop.id)}
          index={index}
          isPlanning={planning.isSubmitting}
          isReordering={isReordering}
          load={load}
          onDetach={(loadId) => void handleDetachLoad(loadId)}
          onMove={(direction) => handleMoveStop(index, direction)}
          stop={stop}
        />
      ),
    };
  });

  const actions = () => {
    if (!canPlan || isLoading || isError) return null;
    if (isReordering) {
      return (
        <Flex gap={8}>
          <Button
            disabled={planning.isSubmitting}
            onClick={() => {
              setDraftStops(null);
              setPlanningError(null);
            }}
          >
            {t("actions.cancel", "Hủy")}
          </Button>
          <Button
            data-testid="trip-stop-order-save"
            disabled={sameOrder(rows, stops) || invalidLoads.length > 0}
            loading={planning.isSubmitting}
            onClick={() => void handleSaveOrder()}
            type="primary"
          >
            {t("trips.stops.reorderSave", "Lưu thứ tự")}
          </Button>
        </Flex>
      );
    }
    return (
      <Flex gap={8} wrap>
        {stops.length > 1 ? (
          <Button
            data-testid="trip-stop-reorder-btn"
            icon={<OrderedListOutlined />}
            onClick={() => {
              setIsAttachOpen(false);
              setPlanningError(null);
              setDraftStops(stops);
            }}
          >
            {t("trips.stops.reorder", "Đổi thứ tự")}
          </Button>
        ) : null}
        <Button
          data-testid="trip-attach-load-toggle"
          icon={<PlusOutlined />}
          onClick={() => {
            setPlanningError(null);
            setIsAttachOpen((prev) => !prev);
          }}
        >
          {t("trips.stops.attachLoad", "Gắn đơn hàng")}
        </Button>
      </Flex>
    );
  };

  const content = () => {
    if (isLoading) return <Skeleton active paragraph={{ rows: 5 }} title={false} />;
    if (isError) {
      return (
        <Alert
          action={
            <Button onClick={() => void refetch()} size="small">
              {t("actions.retry")}
            </Button>
          }
          description={error ? apiErrorText(error, t, "") || undefined : undefined}
          message={t("trips.stops.loadFailed", "Không thể tải danh sách điểm dừng")}
          showIcon
          type="error"
        />
      );
    }
    if (stops.length === 0) {
      return (
        <Empty
          description={t("trips.stops.empty", "Chưa có điểm dừng nào được ghi nhận cho chuyến này")}
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      );
    }
    return <Steps className="trip-stops" direction="vertical" items={items} size="small" />;
  };

  return (
    <Card
      data-testid="trip-stops-timeline"
      extra={actions()}
      title={t("tripDetail.stops.title")}
    >
      <Flex gap={16} vertical>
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
            closable
            data-testid="trip-planning-error"
            message={planningError}
            onClose={() => setPlanningError(null)}
            showIcon
            type="error"
          />
        ) : null}

        {isReordering ? (
          <Alert
            message={t(
              "trips.stops.reorderHint",
              "Dùng mũi tên để đổi thứ tự các điểm chưa bắt đầu. Điểm lấy hàng phải nằm trước điểm giao của cùng đơn hàng.",
            )}
            showIcon
            type="info"
          />
        ) : null}

        {invalidLoads.length > 0 ? (
          <Alert
            data-testid="trip-stop-order-invalid"
            message={t(
              "trips.stops.reorderInvalid",
              "Điểm lấy hàng phải đứng trước điểm giao hàng của cùng một đơn hàng.",
            )}
            showIcon
            type="error"
          />
        ) : null}

        {content()}

        {etaQuery.data && etaQuery.data.limitations.length > 0 && !isReordering ? (
          <Typography.Text data-testid="trip-eta-limitations" type="secondary">
            {etaQuery.data.limitations
              .map((code) => t(`loadDetail.eta.limitations.${code}`, { defaultValue: code }))
              .join(" · ")}
          </Typography.Text>
        ) : null}
      </Flex>
    </Card>
  );
};
