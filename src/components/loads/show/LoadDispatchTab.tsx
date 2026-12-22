/**
 * Tab Điều phối & hành trình: Load → Trip → Truck → Driver Assignment → Trip Stops.
 * - Chuyến tìm qua GET /api/trips?loadId= (useTripCandidatesForLoad), chọn mặc định theo selectTripForLoad.
 * - Chỉ hiển thị phân công khi chuyến được XÁC MINH có điểm dừng thuộc Load (stops.loadId).
 * - Chưa có chuyến: Empty + mở Dispatch Center. Không có nút tạo/gán chuyến vì backend chưa có
 *   API gắn Load vào Trip (CreateTripRequest không nhận load/điểm dừng).
 */
import { DeploymentUnitOutlined, DisconnectOutlined } from "@ant-design/icons";
import { useCan, useOne } from "@refinedev/core";
import { Alert, App, Button, Card, Empty, Popconfirm, Result, Select, Skeleton, Space, Tooltip, Typography } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { LoadAttachTripCard } from "@/components/loads/show/LoadAttachTripCard";
import { LoadRouteMap } from "@/components/loads/show/LoadRouteMap";
import { LoadTripInfo } from "@/components/loads/show/LoadTripInfo";
import { LoadTripStopsTable } from "@/components/loads/show/LoadTripStopsTable";
import { TripDriverAssignments } from "@/components/trips/show/TripDriverAssignments";
import { routes } from "@/constants/routes";
import { useTripCandidatesForLoad } from "@/hooks/tms-flow/useTripsForLoad";
import { useLoadEta } from "@/hooks/loads/useLoadTracking";
import { useTripEta, useTripPlanningActions } from "@/hooks/trips/useTripPlanning";
import { useTripStopActions } from "@/hooks/trips/useTripStopActions";
import type { Load } from "@/types/loads/load.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { apiErrorText } from "@/utils/apiErrorText";
import { selectTripForLoad } from "@/utils/tms-flow/tripForLoad";
import { isLockedStop } from "@/utils/trips/stopReorder";

const CLOSED_TRIP_STATUSES = new Set(["COMPLETED", "CANCELLED"]);
const FINAL_LOAD_STATUSES = new Set(["DELIVERED", "CANCELLED", "COMPLETED"]);

export function LoadDispatchTab({ load }: { load: Load }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const loadId = String(load.id);
  const tripsAccess = useCan({ resource: "trips", action: "list" });
  const canReadTrips = tripsAccess.data?.can === true;
  const canManageTrips = useCan({ resource: "trips", action: "edit" }).data?.can === true;
  const canDispatch = useCan({ resource: "loads", action: "dispatch", params: { id: loadId } }).data?.can === true;
  const candidates = useTripCandidatesForLoad(loadId, { enabled: canReadTrips });
  // Backend từ chối gắn Load đã giao/hủy (LOAD_IMMUTABLE_STATUS): ẩn luôn thẻ gắn chuyến.
  const canAttach = !FINAL_LOAD_STATUSES.has(String(load.status).toUpperCase()) && !load.cancelledAt;
  const [chosenTripId, setChosenTripId] = useState<string | null>(null);

  const trips = candidates.trips;
  const trip = trips.find((item) => item.id === chosenTripId) ?? selectTripForLoad(trips);
  const stops = useTripStopActions(trip?.id ?? "");
  const verified = Boolean(trip) && !stops.isLoading && stops.stops.some((stop) => stop.loadId === loadId);
  const truckQuery = useOne<TruckResponse>({
    resource: "trucks",
    id: trip?.truckId ?? "",
    queryOptions: { enabled: verified && Boolean(trip?.truckId) },
    errorNotification: false,
  });
  const truck = verified ? truckQuery.data?.data : undefined;

  const { message } = App.useApp();
  const planning = useTripPlanningActions();
  const tripEta = useTripEta(trip?.id, { enabled: verified });
  const loadEta = useLoadEta(loadId, { enabled: verified });
  const tripOpen = Boolean(trip) && !CLOSED_TRIP_STATUSES.has(String(trip?.status).toUpperCase());
  const canPlan = canManageTrips && tripOpen;
  const ownStopsPending = stops.stops.filter((stop) => stop.loadId === loadId).every((stop) => !isLockedStop(stop));

  const refreshPlan = () => {
    candidates.refetch();
    stops.refetch();
    tripEta.refetch();
    loadEta.refetch();
  };
  const runPlanning = async (action: () => Promise<unknown>, success: string): Promise<boolean> => {
    try {
      await action();
      message.success(success);
      refreshPlan();
      return true;
    } catch (failure) {
      const code = (failure as { code?: string })?.code;
      message.error(code === "VERSION_CONFLICT"
        ? t("loadShow.planning.versionConflict")
        : apiErrorText(failure, t, t("loadShow.planning.actionError")));
      refreshPlan();
      return false;
    }
  };
  const saveOrder = (stopIds: string[]) => (trip
    ? runPlanning(() => planning.reorderStops(trip.id, { stopIds, expectedVersion: trip.version ?? 0 }), t("loadShow.planning.orderSaved"))
    : Promise.resolve(false));
  const detach = () => (trip
    ? runPlanning(() => planning.detachLoad(trip.id, loadId, trip.version ?? 0), t("loadShow.planning.detached"))
    : Promise.resolve(false));

  const openDispatch = canDispatch ? (
    <Button type="primary" icon={<DeploymentUnitOutlined />} onClick={() => navigate(`${routes.tmsFlow.dispatch}?shipment=${encodeURIComponent(loadId)}`)}>
      {t("loadShow.dispatch.openDispatch")}
    </Button>
  ) : null;

  const tripSection = (() => {
    if (tripsAccess.isLoading) return <Skeleton active />;
    if (!canReadTrips) return <div data-testid="load-dispatch-forbidden"><Result status="403" subTitle={t("loadShow.dispatch.tripsForbidden")} /></div>;
    if (candidates.isLoading) return <Card><Skeleton active /><Typography.Text type="secondary">{t("loadShow.dispatch.loadingTrips")}</Typography.Text></Card>;
    if (candidates.isError) {
      return (
        <Alert type="error" showIcon message={t("loadShow.dispatch.tripsError")} description={candidates.error?.message}
          action={<Button size="small" onClick={candidates.refetch}>{t("actions.retry")}</Button>} />
      );
    }
    if (!trip) {
      return (
        <Space direction="vertical" size={16} style={{ width: "100%" }}>
          <Card data-testid="load-dispatch-empty">
            <Empty description={<Space direction="vertical" size={4}>
              <Typography.Text strong>{t("loadShow.dispatch.noTrip")}</Typography.Text>
              <Typography.Text type="secondary">{t("loadShow.dispatch.noTripHint")}</Typography.Text>
            </Space>}>
              {openDispatch}
            </Empty>
          </Card>
          {canManageTrips && canAttach && <LoadAttachTripCard loadId={loadId} onAttached={refreshPlan} />}
        </Space>
      );
    }
    return (
      <Space direction="vertical" size={16} style={{ width: "100%" }}>
        {trips.length > 1 && (
          <Card size="small">
            <Space wrap>
              <Typography.Text>{t("loadShow.dispatch.selectTrip")}:</Typography.Text>
              <Select
                style={{ minWidth: 280 }}
                value={trip.id}
                onChange={setChosenTripId}
                options={trips.map((item) => ({ value: item.id, label: `#${item.number} · ${item.name} · ${item.status}` }))}
                data-testid="load-trip-select"
              />
              <Typography.Text type="secondary">{t("loadShow.dispatch.tripCount", { count: trips.length })}</Typography.Text>
            </Space>
          </Card>
        )}
        {stops.isLoading ? <Card><Skeleton active /></Card> : stops.isError ? (
          <Alert type="error" showIcon message={t("loadShow.dispatch.stopsError")} description={stops.error?.message}
            action={<Button size="small" onClick={stops.refetch}>{t("actions.retry")}</Button>} />
        ) : !verified ? (
          <Alert type="warning" showIcon message={t("loadShow.dispatch.notVerified")} data-testid="load-trip-not-verified" />
        ) : (
          <>
            <LoadTripInfo trip={trip} truck={truck} truckError={truckQuery.isError} dispatcherName={load.assignedDispatcherName} />
            <TripDriverAssignments tripId={trip.id} canManage={canManageTrips} />
            <LoadTripStopsTable
              loadId={loadId}
              stops={stops.stops}
              canExecute={stops.canExecute}
              isSubmitting={stops.isSubmitting}
              onTransition={stops.executeTransition}
              eta={tripEta.data ?? null}
              etaLoading={tripEta.isLoading}
              canReorder={canPlan}
              isSavingOrder={planning.isSubmitting}
              onSaveOrder={saveOrder}
              extra={canPlan ? (
                <Popconfirm
                  title={t("loadShow.planning.detachConfirm")}
                  okText={t("loadShow.planning.detach")}
                  cancelText={t("loadShow.planning.cancel")}
                  okButtonProps={{ danger: true }}
                  onConfirm={() => detach()}
                  disabled={!ownStopsPending}
                >
                  <Tooltip title={ownStopsPending ? undefined : t("loadShow.planning.detachLocked")}>
                    <Button danger icon={<DisconnectOutlined />} disabled={!ownStopsPending || planning.isSubmitting} data-testid="load-detach-trip">
                      {t("loadShow.planning.detach")}
                    </Button>
                  </Tooltip>
                </Popconfirm>
              ) : null}
            />
          </>
        )}
      </Space>
    );
  })();

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }} data-testid="load-dispatch-tab">
      {tripSection}
      <LoadRouteMap
        load={load}
        trip={verified ? trip : null}
        truck={truck}
        stopCount={verified ? stops.stops.length : null}
        tripStops={verified ? stops.stops : undefined}
        loadEta={verified ? loadEta.data ?? null : null}
        etaLoading={verified && loadEta.isLoading}
        etaError={verified && loadEta.isError}
      />
    </Space>
  );
}
