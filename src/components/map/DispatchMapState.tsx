import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import type { DispatchMapLayersProps } from "@/components/map/dispatchMapLayers.types";
import { extractLoadStopInfo } from "@/utils/tms-flow/mapboxLoadStops";
import { formatVietnameseRouteBadge } from "@/utils/tms-flow/mapboxFormat";
import { isValidCoordinatePair } from "@/utils/tms-flow/mapbox";

/** Dòng trạng thái trên bản đồ: thiếu tọa độ, lỗi tính tuyến, chưa có xe, quãng đường. */
export function DispatchMapState({
  load,
  vehicles,
  isRouteLoading,
  isRouteError,
  isFallbackStraightLine,
  distanceMeters,
  durationSeconds,
  focusVehicleId,
  focusVehicleNumber,
}: DispatchMapLayersProps) {
  const { t } = useTranslation();
  const stopInfo = useMemo(() => extractLoadStopInfo(load), [load]);
  const hasCoordinates = Boolean(stopInfo?.pickup.hasValidCoordinates && stopInfo.delivery.hasValidCoordinates);
  // Demo/E2E rows can share one coordinate for A and B; there is no route to
  // draw, and saying "route failed" would be misleading.
  const samePoint = Boolean(
    hasCoordinates &&
      stopInfo?.pickup.lat === stopInfo?.delivery.lat &&
      stopInfo?.pickup.lng === stopInfo?.delivery.lng,
  );
  const hasAssignedTruck = Boolean(
    load?.assignedTruckId?.trim() || load?.assignedTruckNumber?.trim() || focusVehicleId || focusVehicleNumber,
  );
  const assignedLocation = vehicles.some((vehicle) => {
    const numbersToMatch = [load?.assignedTruckNumber, focusVehicleNumber]
      .filter((value): value is string => Boolean(value))
      .map((value) => value.toLowerCase());
    const matches = (load?.assignedTruckId && vehicle.id === load.assignedTruckId) ||
      (focusVehicleId && vehicle.id === focusVehicleId) ||
      numbersToMatch.includes(vehicle.number?.toLowerCase() ?? "") ||
      numbersToMatch.includes(vehicle.licensePlate?.toLowerCase() ?? "");
    return Boolean(matches && isValidCoordinatePair(vehicle.currentLocationLatitude, vehicle.currentLocationLongitude));
  });
  const routeFailed =
    hasCoordinates &&
    !samePoint &&
    !isRouteLoading &&
    (isRouteError || isFallbackStraightLine);
  const coordinateMessage = samePoint
    ? t("tmsDispatch.map.samePointTitle", {
        defaultValue:
          "Điểm lấy hàng và điểm giao hàng trùng nhau nên không có đường đi để vẽ.",
      })
    : !hasCoordinates
      ? !stopInfo?.pickup.hasValidCoordinates && !stopInfo?.delivery.hasValidCoordinates
        ? t("tmsDispatch.map.missingBothCoordinatesTitle")
        : !stopInfo?.pickup.hasValidCoordinates
          ? t("tmsDispatch.map.missingPickupCoordinates")
          : t("tmsDispatch.map.missingDeliveryCoordinates")
      : null;
  const messages = [
    load && coordinateMessage
      ? `${coordinateMessage}. ${t("tmsDispatch.map.checkLoadAddressHint")}.`
      : null,
    routeFailed ? t("tmsDispatch.map.routeCalculationFailed") : null,
    load && !hasAssignedTruck ? t("tmsDispatch.map.noTruckAssigned") : null,
    load && hasAssignedTruck && !assignedLocation ? t("tmsDispatch.map.noAssignedVehicleLocation") : null,
    load && hasCoordinates && isRouteLoading ? t("tmsDispatch.map.routeLoading") : null,
  ].filter((message): message is string => Boolean(message));
  const routeBadge = !samePoint && !routeFailed && !isRouteLoading
    ? formatVietnameseRouteBadge(distanceMeters, durationSeconds)
    : null;

  return (
    <div className="map-shell__hud">
      {messages.length > 0 ? (
        <div className="map-shell__dispatch-status" data-testid="dispatch-map-status-banner" role="status">
          <strong><span aria-hidden="true">ⓘ</span> {messages[0]}</strong>
          {messages.slice(1).map((message) => <span key={message}>{message}</span>)}
        </div>
      ) : null}
      {load ? (
        <span data-testid="dispatch-map-text-summary">
          <strong>{t("tmsDispatch.map.distanceDurationLabel")}:</strong> {routeBadge ?? "—"}
        </span>
      ) : null}
    </div>
  );
}
