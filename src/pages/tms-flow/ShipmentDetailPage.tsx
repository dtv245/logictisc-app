import { Alert, Button, Spin } from "antd";
import {
  ArrowLeft,
  Banknote,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  RefreshCw,
  Route,
  Sparkles,
  Truck as TruckIcon,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { LoadAiPanel } from "@/components/ai/LoadAiPanel";
import { ApproveSuggestionModal } from "@/components/tms-flow/ApproveSuggestionModal";
import { FlowPanel } from "@/components/tms-flow/FlowPanel";
import { ShipmentRouteStopsPanel } from "@/components/tms-flow/shipment/ShipmentRouteStopsPanel";
import { ShipmentAssignmentPanel } from "@/components/tms-flow/shipment/ShipmentAssignmentPanel";
import { ShipmentMilestonesPanel } from "@/components/tms-flow/shipment/ShipmentMilestonesPanel";
import { ShipmentAiDispatchPanel } from "@/components/tms-flow/shipment/ShipmentAiDispatchPanel";
import { TmsContextBar } from "@/components/tms-flow/TmsContextBar";
import { StatusTag } from "@/components/StatusTag";
import { TmsFlowMap } from "@/components/tms-flow/TmsFlowMap";
import { TmsTimeline } from "@/components/tms-flow/TmsTimeline";
import { routes } from "@/constants/routes";
import { useAiFeatures } from "@/hooks/ai/useAiFeatures";
import { useTmsLoad, useTmsTimeline } from "@/hooks/tms-flow/useTmsQueries";
import { useTmsContext } from "@/hooks/tms-flow/useTmsContext";
import { useTripsForLoad } from "@/hooks/tms-flow/useTripsForLoad";
import { useTmsWorkspace } from "@/hooks/tms-flow/useTmsWorkspace";
import { useMapboxRoute } from "@/hooks/tms-flow/useMapboxRoute";
import { useRouteEstimate } from "@/hooks/useRouteEstimate";
import { findApprovalForLoad } from "@/utils/tms-flow/approvals";
import {
  formatVietnameseDistanceKm,
  validateMapboxPublicToken,
} from "@/utils/tms-flow/mapbox";
import {
  toNetworkVehicles,
  toShipmentMarkers,
  toShipmentRouteLine,
  toTruckMarker,
} from "@/utils/tms-flow/map";
import {
  describeTmsError,
  formatTmsDateTime,
  formatTmsDistance,
  formatTmsMoney,
  operationalStatusMeta,
  riskMeta,
} from "@/utils/tms-flow/presentation";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function ShipmentDetailPage() {
  const navigate = useNavigate();
  const { shipmentId } = useParams<{ shipmentId: string }>();
  const isValidShipmentId = UUID_PATTERN.test(shipmentId ?? "");
  const apiShipmentId = isValidShipmentId ? shipmentId : undefined;
  const loadQuery = useTmsLoad(apiShipmentId);
  const tms = useTmsContext({
    shipmentId: isValidShipmentId ? shipmentId : null,
  });
  const linkedTrip = useTripsForLoad(apiShipmentId);
  const workspace = useTmsWorkspace({ focusedLoadId: apiShipmentId });
  const timeline = useTmsTimeline(apiShipmentId);
  const aiFeatures = useAiFeatures();
  const [reviewOpen, setReviewOpen] = useState(false);

  const load = loadQuery.data;
  const hasMapboxToken = validateMapboxPublicToken(
    import.meta.env.VITE_MAPBOX_ACCESS_TOKEN as string | undefined,
  ).valid;
  const originCoord =
    load?.originLatitude != null && load.originLongitude != null
      ? { latitude: load.originLatitude, longitude: load.originLongitude }
      : null;
  const destCoord =
    load?.destinationLatitude != null && load.destinationLongitude != null
      ? { latitude: load.destinationLatitude, longitude: load.destinationLongitude }
      : null;

  // Dùng cùng nguồn Mapbox Directions (`useMapboxRoute`) như trang `/tms/dispatch` để tuyến đường,
  // số km và thời gian khớp 100% giữa 2 trang. Chỉ fallback OSRM khi không có token Mapbox.
  const mapboxRoute = useMapboxRoute(originCoord, destCoord, {
    enabled: Boolean(load) && hasMapboxToken,
  });
  const osrmRoute = useRouteEstimate(
    hasMapboxToken ? null : originCoord,
    hasMapboxToken ? null : destCoord,
    { includeGeometry: true },
  );

  const activeRouteCoordinates = hasMapboxToken
    ? mapboxRoute.routeCoordinates
    : (osrmRoute.estimate?.coordinates ?? []);
  const activeDistanceMeters = hasMapboxToken
    ? mapboxRoute.distanceMeters
    : (osrmRoute.estimate ? Math.round(osrmRoute.estimate.distanceMiles * 1609.344) : null);
  const activeDurationSeconds = hasMapboxToken
    ? mapboxRoute.durationSeconds
    : (osrmRoute.estimate ? Math.round(osrmRoute.estimate.durationMinutes * 60) : null);
  const activeIsRouteLoading = hasMapboxToken ? mapboxRoute.isLoading : osrmRoute.isLoading;
  const activeIsRouteError = hasMapboxToken ? mapboxRoute.isError : osrmRoute.isError;
  const activeIsFallbackStraightLine = hasMapboxToken ? mapboxRoute.isFallbackStraightLine : false;

  const mapRoutes = toShipmentRouteLine(load, activeRouteCoordinates);
  const truckItems = workspace.trucks.data?.items ?? [];
  const assignedTruck = truckItems.find(
    (truck) => truck.id === load?.assignedTruckId,
  );
  const approval = findApprovalForLoad(workspace.approvals, load?.id);
  const assignedMarker = toTruckMarker(assignedTruck);
  const markers = [
    ...toShipmentMarkers(load),
    ...(assignedMarker ? [assignedMarker] : []),
  ];

  if (isValidShipmentId && loadQuery.isLoading) {
    return (
      <div className="tms-page tms-flow--centered" aria-busy="true">
        <Spin size="large" />
        <p className="tms-muted">Đang tải thông tin lô hàng…</p>
      </div>
    );
  }

  if (loadQuery.error) {
    return (
      <div className="tms-page">
        <Alert
          action={
            <Button
              icon={<RefreshCw size={14} aria-hidden="true" />}
              onClick={() => void loadQuery.refetch()}
            >
              Thử lại
            </Button>
          }
          description={describeTmsError(loadQuery.error)}
          message="Không tải được lô hàng"
          showIcon
          type="error"
        />
        <div className="tms-row">
          <Button
            icon={<ArrowLeft size={14} aria-hidden="true" />}
            onClick={() => navigate(tms.buildUrl("dispatch"))}
          >
            Quay lại điều phối
          </Button>
        </div>
      </div>
    );
  }

  if (!load) {
    return (
      <div className="tms-page">
        <FlowPanel title="Không tìm thấy lô hàng">
          <p className="tms-muted">
            Không có lô hàng khớp với “{shipmentId}”. Lô hàng có thể thuộc công ty khác hoặc đã bị xóa.
          </p>
          <Button
            icon={<ArrowLeft size={14} aria-hidden="true" />}
            onClick={() => navigate(tms.buildUrl("dispatch"))}
          >
            Quay lại điều phối
          </Button>
        </FlowPanel>
      </div>
    );
  }

  const status = operationalStatusMeta[load.status];
  const risk = riskMeta[load.risk];
  const routeDistanceLabel =
    !activeIsFallbackStraightLine && activeDistanceMeters
      ? formatVietnameseDistanceKm(activeDistanceMeters)
      : null;
  const displayedDistance = routeDistanceLabel ?? formatTmsDistance(load.distance);

  const isCancelled = load.status === "cancelled" || Boolean(load.cancelledAt);
  const progressSteps = [
    {
      key: "dispatched",
      label: "Điều phối",
      timestamp: load.dispatchedAt,
      done: Boolean(load.dispatchedAt) || ["dispatched", "in_transit", "delivered"].includes(load.status),
    },
    {
      key: "picked_up",
      label: "Lấy hàng",
      timestamp: load.pickedUpAt,
      done: Boolean(load.pickedUpAt) || ["in_transit", "delivered"].includes(load.status),
    },
    {
      key: "in_transit",
      label: "Đang vận chuyển",
      timestamp: null,
      done: load.status === "in_transit" || load.status === "delivered",
    },
    {
      key: "delivered",
      label: "Giao hàng",
      timestamp: load.deliveredAt,
      done: Boolean(load.deliveredAt) || load.status === "delivered",
    },
  ];


  return (
    <div className="tms-page tms-shipment-page">
      {/* Thanh điều hướng ngữ cảnh & hành động */}
      <div className="tms-shipment-topbar">
        <div className="tms-shipment-topbar__left">
          <Button
            icon={<ArrowLeft size={14} aria-hidden="true" />}
            onClick={() =>
              navigate(tms.buildUrl("dispatch", { shipmentId: load.id }))
            }
            type="text"
          >
            Điều phối
          </Button>
          <TmsContextBar
            active="shipmentDetail"
            buildUrl={tms.buildUrl}
            context={{
              ...tms,
              shipmentId: load.id,
              truckId: load.assignedTruckId ?? null,
              tripId: linkedTrip.trip?.id ?? null,
            }}
            shipmentLabel={load.number != null ? `#${load.number}` : null}
            tripLabel={
              linkedTrip.trip
                ? (linkedTrip.trip.name ||
                  (linkedTrip.trip.number != null
                    ? `#${linkedTrip.trip.number}`
                    : null))
                : null
            }
            testIdPrefix="shipment-context"
            truckLabel={
              assignedTruck?.licensePlate ?? assignedTruck?.number ?? null
            }
          />
        </div>
        <div className="tms-hero__actions">
          {assignedTruck ? (
            <Button
              icon={<TruckIcon size={14} aria-hidden="true" />}
              onClick={() => navigate(`/trucks/show/${assignedTruck.id}`)}
            >
              Xem xe
            </Button>
          ) : null}
          <Button
            icon={<ExternalLink size={14} aria-hidden="true" />}
            onClick={() =>
              navigate(routes.resources.loads.show.replace(":id", load.id))
            }
          >
            Hồ sơ lô hàng
          </Button>
          {approval ? (
            <Button
              icon={<Sparkles size={14} aria-hidden="true" />}
              onClick={() => setReviewOpen(true)}
              type="primary"
            >
              Xem đề xuất AI
            </Button>
          ) : null}
        </div>
      </div>

      {/* Thẻ tổng quan lô hàng (Hero Header + Thanh tiến trình + 4 chỉ số chính) */}
      <FlowPanel className="tms-shipment-hero-panel">
        <div className="tms-hero">
          <div className="tms-hero__head">
            <div className="tms-shipment-title-block">
              <div className="tms-shipment-title-row">
                <span className="tms-shipment-code" data-testid="shipment-detail-id">
                  #{load.number}
                </span>
                <h1 className="tms-shipment-name">{load.name}</h1>
              </div>
              <div className="tms-shipment-meta-line">
                <span className="tms-shipment-meta-chip">
                  <Building2 size={14} aria-hidden="true" />
                  <span>{load.customerName || "Chưa rõ khách hàng"}</span>
                </span>
                {load.originCity !== "—" && load.destinationCity !== "—" ? (
                  <span className="tms-shipment-meta-chip tms-shipment-meta-chip--lane">
                    <Route size={14} aria-hidden="true" />
                    <span>{load.originCity} → {load.destinationCity}</span>
                  </span>
                ) : null}
              </div>
            </div>
            <div className="tms-shipment-badges">
              <StatusTag label={status.label} tone={status.tone} />
              {load.risk !== "none" ? (
                <StatusTag label={risk.label} tone={risk.tone} />
              ) : null}
              {load.isHazmat ? (
                <StatusTag
                  label={load.hazmatClass ? `Hàng nguy hiểm · ${load.hazmatClass}` : "Hàng nguy hiểm"}
                  tone="error"
                />
              ) : null}
            </div>
          </div>

          {/* Thanh tiến trình 4 bước vận hành */}
          {isCancelled ? (
            <div className="tms-shipment-cancelled-bar" role="status">
              <XCircle size={16} aria-hidden="true" />
              <span>
                Lô hàng đã bị hủy{load.cancelledAt ? ` vào ${formatTmsDateTime(load.cancelledAt)}` : ""}.
              </span>
            </div>
          ) : (
            <ol className="tms-shipment-stepper" aria-label="Tiến trình vận hành lô hàng">
              {progressSteps.map((step) => (
                <li
                  key={step.key}
                  className={`tms-shipment-stepper__step${step.done ? " is-done" : ""}`}
                >
                  <div className="tms-shipment-stepper__head">
                    <span className="tms-shipment-stepper__icon" aria-hidden="true">
                      {step.done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                    </span>
                    <span className="tms-shipment-stepper__label">{step.label}</span>
                  </div>
                  <span className="tms-shipment-stepper__time">
                    {step.timestamp ? formatTmsDateTime(step.timestamp) : step.done ? "Đã hoàn tất" : "Chưa thực hiện"}
                  </span>
                </li>
              ))}
            </ol>
          )}

          {/* 4 chỉ số vận hành cốt lõi */}
          <dl className="tms-hero__metrics">
            <div className="tms-hero__metric">
              <dt>
                <Clock size={13} aria-hidden="true" />
                <span>Giờ lấy hàng yêu cầu</span>
              </dt>
              <dd>{formatTmsDateTime(load.requestedPickupDate)}</dd>
            </div>
            <div className="tms-hero__metric">
              <dt>
                <CalendarCheck size={13} aria-hidden="true" />
                <span>Giờ giao hàng yêu cầu</span>
              </dt>
              <dd data-testid="shipment-detail-delivery">
                {formatTmsDateTime(load.requestedDeliveryDate)}
              </dd>
            </div>
            <div className="tms-hero__metric">
              <dt>
                <Route size={13} aria-hidden="true" />
                <span>Quãng đường tuyến</span>
              </dt>
              <dd>{displayedDistance}</dd>
            </div>
            <div className="tms-hero__metric">
              <dt>
                <Banknote size={13} aria-hidden="true" />
                <span>Cước vận chuyển</span>
              </dt>
              <dd>
                {formatTmsMoney(
                  load.deliveryCostAmount,
                  load.deliveryCostCurrency,
                )}
              </dd>
            </div>
          </dl>
        </div>
      </FlowPanel>

      {/* Bố cục 2 cột: Trái (Bản đồ + Dòng thời gian + AI) | Phải (Địa chỉ A→B + Phân công + Mốc + Điều phối AI) */}
      <div className="tms-detail">
        <div className="tms-stack">
          <TmsFlowMap
            dispatchMode={true}
            selectedLoad={load}
            dispatchVehicles={assignedTruck ? [assignedTruck] : []}
            routeCoordinates={activeRouteCoordinates}
            distanceMeters={activeDistanceMeters}
            durationSeconds={activeDurationSeconds}
            isFallbackStraightLine={activeIsFallbackStraightLine}
            markers={markers}
            routes={mapRoutes}
            isRouteLoading={activeIsRouteLoading}
            isRouteError={activeIsRouteError}
            subtitle={
              load.originCity !== "—" && load.destinationCity !== "—"
                ? `${load.originCity} → ${load.destinationCity}`
                : undefined
            }
            testId="shipment-map"
            title="Bản đồ hành trình"
            vehicles={toNetworkVehicles(assignedTruck ? [assignedTruck] : [])}
          />

          <FlowPanel title="Dòng thời gian vận hành">
            {timeline.isLoading ? (
              <Spin size="small" />
            ) : timeline.error ? (
              <Alert
                action={
                  <Button
                    icon={<RefreshCw size={14} aria-hidden="true" />}
                    onClick={() => void timeline.refetch()}
                    size="small"
                  >
                    Thử lại
                  </Button>
                }
                description={describeTmsError(timeline.error)}
                message="Không tải được dòng thời gian vận hành"
                showIcon
                type="warning"
              />
            ) : (
              <TmsTimeline
                emptyLabel="Chưa có sự kiện vận hành cho lô hàng này."
                events={timeline.data?.events ?? []}
              />
            )}
          </FlowPanel>

          {aiFeatures.enabled ? (
            <FlowPanel
              subtitle="Phân tích khoảng trống dữ liệu và đề xuất từ AI điều phối"
              title="Trợ lý AI"
            >
              <LoadAiPanel loadId={load.id} />
            </FlowPanel>
          ) : null}
        </div>

        <aside className="tms-stack tms-shipment-sidebar" aria-label="Thông tin chi tiết lô hàng">
          <ShipmentRouteStopsPanel load={load} />

          <ShipmentAssignmentPanel assignedTruck={assignedTruck} load={load} />

          <ShipmentMilestonesPanel load={load} />

          <ShipmentAiDispatchPanel approval={approval} onReview={() => setReviewOpen(true)} />

          <FlowPanel title="Chia sẻ và liên lạc">
            <p className="tms-muted" style={{ margin: 0, lineHeight: 1.55 }}>
              Liên kết theo dõi công khai và kênh nhắn tin khách hàng chưa được kích hoạt cho lô hàng này.
            </p>
          </FlowPanel>
        </aside>
      </div>

      {approval && reviewOpen ? (
        <ApproveSuggestionModal
          approval={approval}
          key={approval.suggestion.decisionId}
          onClose={() => setReviewOpen(false)}
          open
        />
      ) : null}
    </div>
  );
}
