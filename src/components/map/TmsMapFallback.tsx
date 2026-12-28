import { MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";

import { LegendPin } from "@/components/map/MapLegendIcons";
import type { DispatchMapStopInfo } from "@/types/tms-flow/mapbox.types";

interface TmsMapFallbackProps {
  laneHeadingText: string | null;
  mapStatusMessages: string[];
  stopInfo: { pickup: DispatchMapStopInfo; delivery: DispatchMapStopInfo } | null;
}

/** Nội dung thay thế khi không dựng được Mapbox. */
export const TmsMapFallback = ({
  laneHeadingText,
  mapStatusMessages,
  stopInfo,
}: TmsMapFallbackProps) => {
  const { t } = useTranslation();
  return (
  <div className="tms-map__fallback-box" data-testid="mapbox-fallback-notice">
    <div className="tms-map__fallback-message" data-testid="dispatch-map-fallback-status-banner" role="status">
      <MapPin aria-hidden="true" size={20} />
      <div>
        {mapStatusMessages.map((message) => <p key={message}>{message}</p>)}
      </div>
    </div>
    {stopInfo ? (
      <div className="tms-map__fallback-route" data-testid="tms-map-text-route">
        <strong>
          <LegendPin label="A" type="origin" size={18} />{" "}
          <span>{stopInfo.pickup.label}</span>{" "}
          <span aria-hidden="true">→</span>{" "}
          <LegendPin label="B" type="destination" size={18} />{" "}
          <span>{stopInfo.delivery.label}</span>
        </strong>
        <p>
          <b>{t("tmsDispatch.map.origin")} (A):</b> {stopInfo.pickup.address}
        </p>
        <p>
          <b>{t("tmsDispatch.map.destination")} (B):</b> {stopInfo.delivery.address}
        </p>
      </div>
    ) : laneHeadingText ? (
      <div className="tms-map__fallback-route" data-testid="tms-map-text-route">
        <strong>{laneHeadingText}</strong>
      </div>
    ) : null}
  </div>
  );
};
