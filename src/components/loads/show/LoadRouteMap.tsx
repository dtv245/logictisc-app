/**
 * Bản đồ hành trình của Load: dùng lại TmsFlowMap + useShipmentRoute (cùng nguồn với màn TMS).
 * Xe chỉ lấy từ chuyến đã xác minh (Trip → Truck) và chỉ vẽ khi xe có GPS thật.
 * Tuyến là ước tính Mapbox/OSRM, được ghi rõ. ETA lấy từ GET /api/loads/{id}/eta (backend tính theo tuyến và GPS xe).
 * Điểm dừng của Load khác trên cùng chuyến được vẽ thành chấm đánh số theo thứ tự chuyến.
 */
import { Card, Col, Descriptions, Row, Space, Tag, Typography } from "antd";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { TmsFlowMap } from "@/components/map/TmsFlowMap";
import { useShipmentRoute } from "@/hooks/tms-flow/useShipmentRoute";
import type { Load } from "@/types/loads/load.types";
import type { LoadEtaView } from "@/types/loads/loadTracking.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { resolveApiErrorMessage } from "@/utils/errorMessages";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { formatVietnameseDistanceKm } from "@/utils/tms-flow/mapboxFormat";
import { tripStopsToWaypoints } from "@/utils/loads/loadMapWaypoints";
import { shipmentForTrip } from "@/utils/loads/loadShipmentView";

export interface LoadRouteMapProps {
  load: Load;
  trip: Trip | null;
  truck: TruckResponse | undefined;
  stopCount: number | null;
  /** Điểm dừng của chuyến đã xác minh; điểm của Load khác vẽ thành chấm đánh số. */
  tripStops?: TripStopExecution[];
  loadEta?: LoadEtaView | null;
  etaLoading?: boolean;
  etaError?: boolean;
}

export function LoadRouteMap({ load, trip, truck, stopCount, tripStops, loadEta, etaLoading, etaError }: LoadRouteMapProps) {
  const { t } = useTranslation();
  const duration = (seconds: number | null) => {
    if (seconds == null) return "—";
    const minutes = Math.round(seconds / 60);
    return minutes >= 60
      ? t("loadShow.dispatch.hoursMinutes", { hours: Math.floor(minutes / 60), minutes: minutes % 60 })
      : t("loadShow.dispatch.minutes", { count: minutes });
  };
  const shipment = shipmentForTrip(load, trip);
  const route = useShipmentRoute(shipment);
  const vehicles = truck ? [truck] : [];
  const waypoints = useMemo(
    () => (tripStops?.length ? tripStopsToWaypoints(tripStops, String(load.id), {
      pickup: t("tmsDispatch.map.origin"),
      delivery: t("tmsDispatch.map.destination"),
    }) : []),
    [load.id, t, tripStops],
  );

  const routeStatus = route.isLoading
    ? <Tag>{t("loadShow.dispatch.routeLoading")}</Tag>
    : route.isError || route.routeCoordinates.length === 0
      ? <Tag color="default">{t("loadShow.dispatch.routeUnavailable")}</Tag>
      : route.isFallbackStraightLine
        ? <Tag color="warning">{t("loadShow.dispatch.routeFallback")}</Tag>
        : <Tag color="processing">{t("loadShow.dispatch.routeEstimated")}</Tag>;
  const etaText = (value?: string | null, source?: string | null) => (value
    ? <span>{formatDateTime(value)} <Typography.Text type="secondary" style={{ fontSize: 12 }}>({t(`loadShow.eta.sources.${source}`, { defaultValue: source ?? "" })})</Typography.Text></span>
    : "—");
  const etaUnavailable = (text: string) => <Typography.Text type="secondary">{text}</Typography.Text>;
  const etaItems = etaLoading
    ? [{ key: "eta", label: t("loadShow.dispatch.eta"), children: etaUnavailable(t("loadShow.eta.loading")) }]
    : etaError
      ? [{ key: "eta", label: t("loadShow.dispatch.eta"), children: etaUnavailable(t("loadShow.eta.error")) }]
      : !loadEta
        ? [{ key: "eta", label: t("loadShow.dispatch.eta"), children: etaUnavailable(t("loadShow.dispatch.etaUnavailable")) }]
        : !loadEta.available
          ? [{ key: "eta", label: t("loadShow.dispatch.eta"), children: etaUnavailable(
            t(`loadShow.eta.reasons.${loadEta.unavailableReason}`, {
              defaultValue: loadEta.unavailableReason ? resolveApiErrorMessage(loadEta.unavailableReason, {}, t("loadShow.eta.error"), t) : t("loadShow.eta.error"),
            })) }]
          : [
            { key: "pickupEta", label: t("loadShow.eta.pickup"), children: etaText(loadEta.pickupEta, loadEta.pickupEtaSource) },
            { key: "deliveryEta", label: t("loadShow.eta.delivery"), children: (
              <Space direction="vertical" size={2} data-testid="load-delivery-eta">
                {etaText(loadEta.deliveryEta, loadEta.deliveryEtaSource)}
                {loadEta.deliveryLateMinutes != null && (loadEta.deliveryLateMinutes > 0
                  ? <Tag color="error">{t("loadShow.eta.late", { minutes: loadEta.deliveryLateMinutes })}</Tag>
                  : <Tag color="success">{t("loadShow.eta.onTime")}</Tag>)}
                {loadEta.limitations.length > 0 && (
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {loadEta.limitations.map((code) => t(`loadShow.eta.limitations.${code}`, { defaultValue: code })).join(" · ")}
                  </Typography.Text>
                )}
              </Space>
            ) },
          ];
  const hasRealRoute = !route.isError && !route.isFallbackStraightLine && route.routeCoordinates.length > 0;

  return (
    <Card title={t("loadShow.dispatch.route")} data-testid="load-route-map">
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={16}>
          <TmsFlowMap
            selectedLoad={shipment}
            waypoints={waypoints}
            dispatchVehicles={vehicles}
            routeCoordinates={route.routeCoordinates}
            distanceMeters={route.distanceMeters}
            durationSeconds={route.durationSeconds}
            isFallbackStraightLine={route.isFallbackStraightLine}
            isRouteLoading={route.isLoading}
            isRouteError={route.isError}
            testId="load-show-map"
          />
        </Col>
        <Col xs={24} xl={8}>
          <Descriptions
            size="small"
            column={1}
            bordered
            items={[
              { key: "distance", label: t("loadShow.dispatch.routeDistance"),
                children: hasRealRoute && route.distanceMeters != null ? formatVietnameseDistanceKm(route.distanceMeters / 1000) : "—" },
              { key: "duration", label: t("loadShow.dispatch.routeDuration"), children: hasRealRoute ? duration(route.durationSeconds) : "—" },
              ...etaItems,
              { key: "stops", label: t("loadShow.dispatch.stopCount"), children: stopCount ?? "—" },
              { key: "status", label: t("loadShow.dispatch.routeStatus"), children: routeStatus },
            ]}
          />
          <Typography.Paragraph type="secondary" style={{ marginTop: 12, marginBottom: 0 }}>
            {t("loadShow.dispatch.mapStopsNote")}
          </Typography.Paragraph>
        </Col>
      </Row>
    </Card>
  );
}
