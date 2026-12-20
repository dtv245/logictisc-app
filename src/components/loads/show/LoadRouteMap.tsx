/**
 * Bản đồ hành trình của Load: dùng lại TmsFlowMap + useShipmentRoute (cùng nguồn với màn TMS).
 * Xe chỉ lấy từ chuyến đã xác minh (Trip → Truck) và chỉ vẽ khi xe có GPS thật.
 * Tuyến là ước tính Mapbox/OSRM, được ghi rõ; không có ETA vì backend chưa cung cấp nguồn ETA.
 */
import { Card, Col, Descriptions, Row, Tag, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { TmsFlowMap } from "@/components/tms-flow/TmsFlowMap";
import { useShipmentRoute } from "@/hooks/tms-flow/useShipmentRoute";
import type { Load } from "@/types/loads/load.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { formatVietnameseDistanceKm } from "@/utils/tms-flow/mapbox";
import { shipmentForTrip } from "@/utils/loads/loadShipmentView";

export interface LoadRouteMapProps {
  load: Load;
  trip: Trip | null;
  truck: TruckResponse | undefined;
  stopCount: number | null;
}

export function LoadRouteMap({ load, trip, truck, stopCount }: LoadRouteMapProps) {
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

  const routeStatus = route.isLoading
    ? <Tag>{t("loadShow.dispatch.routeLoading")}</Tag>
    : route.isError || route.routeCoordinates.length === 0
      ? <Tag color="default">{t("loadShow.dispatch.routeUnavailable")}</Tag>
      : route.isFallbackStraightLine
        ? <Tag color="warning">{t("loadShow.dispatch.routeFallback")}</Tag>
        : <Tag color="processing">{t("loadShow.dispatch.routeEstimated")}</Tag>;
  const hasRealRoute = !route.isError && !route.isFallbackStraightLine && route.routeCoordinates.length > 0;

  return (
    <Card title={t("loadShow.dispatch.route")} data-testid="load-route-map">
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={16}>
          <TmsFlowMap
            selectedLoad={shipment}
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
              { key: "eta", label: t("loadShow.dispatch.eta"), children: <Typography.Text type="secondary">{t("loadShow.dispatch.etaUnavailable")}</Typography.Text> },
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
