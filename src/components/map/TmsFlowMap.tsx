import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Skeleton } from "antd";
import { MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";

import { FlowPanel } from "@/components/ui/FlowPanel";
import type {
  DispatchMapVehicleInput,
  DispatchMapWaypoint,
  MapboxLngLat,
} from "@/types/tms-flow/mapbox.types";
import {
  type DispatchLoadStopSource,
  extractLoadStopInfo,
} from "@/utils/tms-flow/mapboxLoadStops";
import { formatVietnameseRouteBadge } from "@/utils/tms-flow/mapboxFormat";
import {
  normalizeDispatchMapVehicles,
  validateMapboxPublicToken,
} from "@/utils/tms-flow/mapbox";
import { logger } from "@/lib/logger";
import { env } from "@/config/env";
import { TmsMapFallback } from "@/components/map/TmsMapFallback";
import { TmsMapSummary } from "@/components/map/TmsMapSummary";
import { TmsMapLegend } from "@/components/map/TmsMapLegend";
// Bản đồ này dùng cả ở ngoài các trang /tms, nên tự nạp kiểu dáng của nó.
import "@/styles/tms-flow.scss";

const LazyMapboxDispatchMapCanvas = React.lazy(
  () => import("@/components/map/MapboxDispatchMapCanvas"),
);

const EMPTY_DISPATCH_VEHICLES: readonly DispatchMapVehicleInput[] = [];
const EMPTY_ROUTE_COORDINATES: MapboxLngLat[] = [];

export interface TmsFlowMapProps {
  highlightedVehicleId?: string;
  isRouteLoading?: boolean;
  isRouteError?: boolean;
  title?: string;
  subtitle?: string;
  testId?: string;
  routeFallback?: {
    origin: string;
    destination: string;
    coordinatesAvailable: boolean;
  };
  /** Bản đồ tổng quan chỉ hiển thị xe và giữ mức zoom đủ gần khu vực vận hành. */
  overviewMode?: boolean;
  /** Bản nhỏ cho ngăn xem nhanh: chỉ có bản đồ, bỏ khung, khối chữ và chú thích bên dưới. */
  compact?: boolean;
  /** Chiều cao bản đồ ở bản nhỏ. */
  mapHeight?: number;
  /** Chữ của nút căn giữa; mặc định nói về lô hàng đang chọn. */
  recenterLabel?: string;
  /** Lô hàng đang chọn ở màn điều phối. */
  selectedLoad?: DispatchLoadStopSource | null;
  /** Điểm dừng khác của chuyến, vẽ thành chấm đánh số (tuyến vẫn là A → B). */
  waypoints?: DispatchMapWaypoint[];
  /** Danh sách xe thực tế từ API (chỉ vẽ xe có tọa độ hợp lệ). */
  dispatchVehicles?: readonly DispatchMapVehicleInput[];
  /** Chuỗi tọa độ [lng, lat] của tuyến đường từ Mapbox Directions (hoặc đường thẳng fallback). */
  routeCoordinates?: MapboxLngLat[];
  /** Khoảng cách mét từ Mapbox Directions API. */
  distanceMeters?: number | null;
  /** Thời gian di chuyển giây từ Mapbox Directions API. */
  durationSeconds?: number | null;
  /** Đánh dấu đang vẽ đường thẳng đứt nét tham khảo khi Directions lỗi/hết hạn mức. */
  isFallbackStraightLine?: boolean;
  /** Cho phép truyền token trong test; mặc định đọc từ VITE_MAPBOX_ACCESS_TOKEN. */
  mapboxToken?: string | null;
}

function hasAssignedTruckReference(load?: DispatchLoadStopSource | null): boolean {
  return Boolean(load?.assignedTruckId?.trim() || load?.assignedTruckNumber?.trim());
}

/** Bản đồ Mapbox của một lô: điểm lấy/giao, vị trí xe và tuyến đường đã tính. */
export function TmsFlowMap({
  highlightedVehicleId,
  isRouteLoading = false,
  isRouteError = false,
  title,
  subtitle,
  testId,
  routeFallback,
  overviewMode = false,
  compact = false,
  mapHeight = 220,
  recenterLabel,
  selectedLoad,
  waypoints,
  dispatchVehicles = EMPTY_DISPATCH_VEHICLES,
  routeCoordinates = EMPTY_ROUTE_COORDINATES,
  distanceMeters = null,
  durationSeconds = null,
  isFallbackStraightLine = false,
  mapboxToken,
}: TmsFlowMapProps) {
  const { t } = useTranslation();
  const [mapRuntimeUnavailableReason, setMapRuntimeUnavailableReason] = useState<string | null>(null);

  const rawEnvToken =
    mapboxToken !== undefined
      ? mapboxToken
      : env.mapboxAccessToken;

  const tokenValidation = useMemo(
    () => validateMapboxPublicToken(rawEnvToken),
    [rawEnvToken],
  );

  useEffect(() => {
    if (!tokenValidation.valid) {
      const warning =
        tokenValidation.reason === "missing"
          ? "[TmsFlowMap] Mapbox public token is missing."
          : tokenValidation.reason === "secret_token_forbidden"
            ? "[TmsFlowMap] Mapbox secret-token prefix is forbidden in the frontend."
            : "[TmsFlowMap] Mapbox token has an invalid prefix; a public pk. token is required.";
      logger.warn(warning);
    }
  }, [tokenValidation.reason, tokenValidation.valid]);

  const stopInfo = useMemo(
    () => extractLoadStopInfo(selectedLoad),
    [selectedLoad],
  );

  const normalizedVehicles = useMemo(
    () =>
      normalizeDispatchMapVehicles(
        dispatchVehicles as DispatchMapVehicleInput[],
        selectedLoad?.assignedTruckId ?? null,
        selectedLoad?.assignedTruckNumber ?? null,
      ),
    [dispatchVehicles, selectedLoad?.assignedTruckId, selectedLoad?.assignedTruckNumber],
  );

  const assignedVehicle = useMemo(
    () => normalizedVehicles.find((v) => v.isAssignedToSelectedLoad) ?? null,
    [normalizedVehicles],
  );

  const routeBadgeText = useMemo(() => {
    if (isFallbackStraightLine || isRouteError) {
      return null;
    }
    return formatVietnameseRouteBadge(distanceMeters, durationSeconds);
  }, [distanceMeters, durationSeconds, isFallbackStraightLine, isRouteError]);

  const statusTextMap = useMemo(
    () => ({
      available: t("tmsDispatch.map.vehicleStatus.available"),
      in_use: t("tmsDispatch.map.vehicleStatus.inUse"),
      maintenance: t("tmsDispatch.map.vehicleStatus.maintenance"),
      out_of_service: t("tmsDispatch.map.vehicleStatus.outOfService"),
      unknown: t("tmsDispatch.map.vehicleStatus.unknown"),
      signal_lost: t("tmsDispatch.map.vehicleStatus.signalLost"),
    }),
    [t],
  );

  const formatUpdatedAtText = useCallback(
    (timeStr: string | null) =>
      timeStr
        ? t("tmsDispatch.map.updatedAtTime", { time: timeStr })
        : t("tmsDispatch.map.updatedAtUnavailable"),
    [t],
  );

  const isDarkTheme = useMemo(() => {
    if (typeof document !== "undefined") {
      const htmlTheme = document.documentElement.getAttribute("data-theme");
      if (htmlTheme === "dark" || document.documentElement.classList.contains("dark")) {
        return true;
      }
    }
    return false;
  }, []);

  const effectiveRouteCoords: MapboxLngLat[] = useMemo(() => {
    if (routeCoordinates.length >= 2) {
      return routeCoordinates;
    }
    if (
      (isFallbackStraightLine || isRouteError) &&
      stopInfo?.pickup.hasValidCoordinates &&
      stopInfo?.delivery.hasValidCoordinates &&
      stopInfo.pickup.lng !== null &&
      stopInfo.pickup.lat !== null &&
      stopInfo.delivery.lng !== null &&
      stopInfo.delivery.lat !== null
    ) {
      return [
        [stopInfo.pickup.lng, stopInfo.pickup.lat],
        [stopInfo.delivery.lng, stopInfo.delivery.lat],
      ];
    }
    return EMPTY_ROUTE_COORDINATES;
  }, [isFallbackStraightLine, isRouteError, routeCoordinates, stopInfo]);

  // Chế độ bản đồ điều phối dùng Mapbox GL JS
  const canRenderMapbox =
    tokenValidation.valid && !mapRuntimeUnavailableReason && Boolean(tokenValidation.token);
  const pickupValid = Boolean(stopInfo?.pickup.hasValidCoordinates);
  const deliveryValid = Boolean(stopInfo?.delivery.hasValidCoordinates);
  const hasAssignedTruck = hasAssignedTruckReference(selectedLoad);
  const onlyPickupMissing = Boolean(stopInfo && !pickupValid && deliveryValid);
  const routeCoordinatesMissing = Boolean(stopInfo && (!pickupValid || !deliveryValid));
  const routeFailure = Boolean(
    selectedLoad &&
      pickupValid &&
      deliveryValid &&
      !isRouteLoading &&
      (isRouteError || isFallbackStraightLine || !tokenValidation.valid),
  );
  const mapStatusMessages = [
    !canRenderMapbox ? t("tmsDispatch.map.mapboxFallbackNotice") : null,
    routeCoordinatesMissing
      ? `${
          !pickupValid && !deliveryValid
            ? `${t("tmsDispatch.map.missingBothCoordinatesTitle")}.`
            : `${
                onlyPickupMissing
                  ? t("tmsDispatch.map.missingPickupCoordinates")
                  : t("tmsDispatch.map.missingDeliveryCoordinates")
              }.`
        } ${t("tmsDispatch.map.checkLoadAddressHint")}.`
      : null,
    routeFailure ? t("tmsDispatch.map.routeCalculationFailed") : null,
    // Ngăn xem nhanh đã nói đơn có xe hay chưa.
    selectedLoad && !hasAssignedTruck && !compact ? t("tmsDispatch.map.noTruckAssigned") : null,
    selectedLoad && hasAssignedTruck && !assignedVehicle
      ? t("tmsDispatch.map.noAssignedVehicleLocation")
      : null,
    selectedLoad && pickupValid && deliveryValid && isRouteLoading && !compact
      ? t("tmsDispatch.map.routeLoading")
      : null,
  ].filter((message): message is string => Boolean(message));

  const assignedTruckSource = dispatchVehicles.find(
    (vehicle) =>
      (selectedLoad?.assignedTruckId && vehicle.id === selectedLoad.assignedTruckId) ||
      (selectedLoad?.assignedTruckNumber &&
        (vehicle.number?.trim().toLowerCase() === selectedLoad.assignedTruckNumber.trim().toLowerCase() ||
          vehicle.licensePlate?.trim().toLowerCase() === selectedLoad.assignedTruckNumber.trim().toLowerCase())),
  );
  const assignedTruckValue = !hasAssignedTruck
    ? t("tmsDispatch.map.noTruckValue")
    : assignedVehicle
      ? `${assignedVehicle.licensePlate}${assignedVehicle.driverName ? ` (${assignedVehicle.driverName})` : ""} · ${statusTextMap[assignedVehicle.displayStatus]}`
      : assignedTruckSource?.licensePlate?.trim() ||
        assignedTruckSource?.number?.trim() ||
        selectedLoad?.assignedTruckNumber?.trim() ||
        "—";

  const laneHeadingText = stopInfo
    ? `${stopInfo.pickup.label} → ${stopInfo.delivery.label}`
    : routeFallback
      ? `${routeFallback.origin} → ${routeFallback.destination}`
      : null;

  const canvasHeight = compact ? mapHeight : 320;

  return (
    <FlowPanel
      className={compact ? "tms-panel--bare" : undefined}
      subtitle={compact ? undefined : subtitle}
      testId={testId}
      title={compact ? undefined : (title ?? t("tmsDispatch.map.title"))}
    >
      <div className={compact ? "tms-map tms-map--compact" : "tms-map"} data-testid="tms-mapbox-container">
        {canRenderMapbox && mapStatusMessages.length > 0 ? (
          <div
            className="tms-map__status-banner"
            data-testid="dispatch-map-status-banner"
            role="status"
          >
            <MapPin aria-hidden="true" size={20} />
            <div>
              {mapStatusMessages.map((message) => <p key={message}>{message}</p>)}
            </div>
          </div>
        ) : null}

        <div
          className="tms-map__canvas"
          style={{
            position: "relative",
            minHeight: overviewMode ? 500 : canvasHeight,
            ...(overviewMode ? { height: 500 } : {}),
            ...(compact ? { height: canvasHeight } : {}),
          }}
        >
          {canRenderMapbox ? (
            <Suspense
              fallback={
                <div
                  data-testid="mapbox-loading-skeleton"
                  style={{
                    width: "100%",
                    height: canvasHeight,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "#f8fafc",
                    borderRadius: 12,
                  }}
                >
                  <Skeleton active paragraph={{ rows: 4 }} style={{ padding: 24, width: "100%" }} />
                </div>
              }
            >
              <LazyMapboxDispatchMapCanvas
                accessToken={tokenValidation.token as string}
                compact={compact}
                overviewMode={overviewMode}
                focusedVehicleId={highlightedVehicleId}
                isDarkTheme={isDarkTheme}
                selectedLoadId={selectedLoad?.id != null ? String(selectedLoad.id) : null}
                pickup={stopInfo?.pickup ?? null}
                delivery={stopInfo?.delivery ?? null}
                waypoints={waypoints}
                routeCoordinates={effectiveRouteCoords}
                isFallbackStraightLine={isFallbackStraightLine || isRouteError}
                routeBadgeText={compact ? null : routeBadgeText}
                vehicles={normalizedVehicles}
                recenterLabel={recenterLabel ?? t("tmsDispatch.map.recenterToLoad")}
                zoomInLabel={t("tmsDispatch.map.zoomIn")}
                zoomOutLabel={t("tmsDispatch.map.zoomOut")}
                pickupTitle={t("tmsDispatch.map.origin")}
                deliveryTitle={t("tmsDispatch.map.destination")}
                licensePlateLabel={t("tmsDispatch.map.licensePlateLabel")}
                driverLabel={t("tmsDispatch.map.driverLabel")}
                noDriverLabel={t("tmsDispatch.map.noDriver")}
                statusLabel={t("tmsDispatch.map.statusLabel")}
                assignedVehicleBadgeLabel={t("tmsDispatch.map.assignedVehicleBadge")}
                statusTextMap={statusTextMap}
                formatUpdatedAtText={formatUpdatedAtText}
                onMapUnavailable={(reason) => setMapRuntimeUnavailableReason(reason)}
              />
            </Suspense>
          ) : (
            <TmsMapFallback
              laneHeadingText={laneHeadingText}
              mapStatusMessages={mapStatusMessages}
              stopInfo={stopInfo}
            />
          )}
        </div>

        {!selectedLoad && !overviewMode ? (
          <p
            className="tms-map__notice"
            data-testid="dispatch-map-no-load"
            style={{ fontSize: 14, color: "#334155", margin: "8px 0 0" }}
          >
            {t("tmsDispatch.map.selectLoadPrompt")}
          </p>
        ) : null}

        {/* Khối tóm tắt tuyến đường rõ ràng ngay dưới bản đồ */}
        {selectedLoad && stopInfo && !compact ? (
          <TmsMapSummary
            assignedTruckValue={assignedTruckValue}
            assignedVehicle={assignedVehicle}
            canRenderMapbox={canRenderMapbox}
            laneHeadingText={laneHeadingText}
            routeBadgeText={routeBadgeText}
            stopInfo={stopInfo}
          />
        ) : null}

        {/* Thanh chú thích bản đồ đồng bộ màu sắc & ký hiệu với ghim thực tế */}
        {compact ? null : <TmsMapLegend />}
      </div>
    </FlowPanel>
  );
}
