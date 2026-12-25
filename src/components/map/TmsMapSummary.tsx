import { useTranslation } from "react-i18next";

import { LegendPin } from "@/components/map/MapLegendIcons";
import { MAP_ICON_PALETTE, MAP_ICONS, vehicleIconId } from "@/lib/mapbox/mapIcons";
import type {
  DispatchMapStopInfo,
  DispatchMapVehiclePoint,
  DispatchMapVehicleStatus,
} from "@/types/tms-flow/mapbox.types";

/** Same tone as the vehicle's map icon, so the info card matches the marker. */
function vehicleStatusDotColor(status: DispatchMapVehicleStatus): string {
  return MAP_ICON_PALETTE[MAP_ICONS[vehicleIconId(status)].color].light;
}

interface TmsMapSummaryProps {
  assignedTruckValue: string;
  assignedVehicle: DispatchMapVehiclePoint | null;
  canRenderMapbox: boolean;
  laneHeadingText: string | null;
  routeBadgeText: string | null;
  stopInfo: { pickup: DispatchMapStopInfo; delivery: DispatchMapStopInfo };
}

/** Tóm tắt tuyến và xe bằng chữ dưới bản đồ. */
export const TmsMapSummary = ({
  assignedTruckValue,
  assignedVehicle,
  canRenderMapbox,
  laneHeadingText,
  routeBadgeText,
  stopInfo,
}: TmsMapSummaryProps) => {
  const { t } = useTranslation();

  return (
    <div
      className="tms-map__text-summary"
      data-testid="dispatch-map-text-summary"
      aria-label={t("tmsDispatch.map.textSummaryTitle")}
    >
      {canRenderMapbox && laneHeadingText ? (
        <div
          className="tms-map__text-route"
          data-testid="tms-map-text-route"
        >
          <span className="tms-map__route-point">
            <LegendPin label="A" type="origin" size={18} />{" "}
            <span>{stopInfo.pickup.label}</span>
          </span>{" "}
          <span className="tms-map__route-arrow" aria-hidden="true">→</span>{" "}
          <span className="tms-map__route-point">
            <LegendPin label="B" type="destination" size={18} />{" "}
            <span>{stopInfo.delivery.label}</span>
          </span>
        </div>
      ) : null}

      {canRenderMapbox ? (
        <div className="tms-map__address-grid">
          <div className="tms-map__address-item">
            <span className="tms-map__address-label">{t("tmsDispatch.map.origin")} (A)</span>
            <span className="tms-map__address-value">{stopInfo.pickup.address}</span>
          </div>
          <div className="tms-map__address-item">
            <span className="tms-map__address-label">{t("tmsDispatch.map.destination")} (B)</span>
            <span className="tms-map__address-value">{stopInfo.delivery.address}</span>
          </div>
        </div>
      ) : null}

      <div className="tms-map__meta-bar">
        <div className="tms-map__meta-item">
          <span className="tms-map__meta-label">{t("tmsDispatch.map.distanceDurationLabel")}:</span>{" "}
          <strong className="tms-map__meta-value">{routeBadgeText ?? "—"}</strong>
        </div>
        <div className="tms-map__meta-item">
          <span className="tms-map__meta-label">{t("tmsDispatch.map.assignedVehicleLabel")}:</span>{" "}
          <strong className="tms-map__meta-value">
            {assignedVehicle ? (
              <span className="tms-map__vehicle-pill">
                <span
                  aria-hidden="true"
                  className="tms-map__status-dot"
                  style={{ backgroundColor: vehicleStatusDotColor(assignedVehicle.displayStatus) }}
                />
                <span>{assignedTruckValue}</span>
              </span>
            ) : (
              assignedTruckValue
            )}
          </strong>
        </div>
      </div>
    </div>
  );
};
