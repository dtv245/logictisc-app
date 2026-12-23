import { MapPin } from "lucide-react";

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
}: TmsMapFallbackProps) => (
  <div
    className="tms-map__fallback-box"
    data-testid="mapbox-fallback-notice"
    style={{
      height: "100%",
      minHeight: "inherit",
      boxSizing: "border-box",
      padding: "24px 20px",
      borderRadius: 12,
      border: "1px solid #cbd5e1",
      background: "#f8fafc",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 14,
      overflow: "auto",
    }}
  >
    <div
      className="tms-map__fallback-message"
      data-testid="dispatch-map-fallback-status-banner"
      role="status"
      style={{ fontSize: 16, textAlign: "center" }}
    >
      <MapPin aria-hidden="true" size={24} />
      <div>
        {mapStatusMessages.map((message) => <p key={message}>{message}</p>)}
      </div>
    </div>
    {stopInfo ? (
      <div
        className="tms-map__fallback-route"
        data-testid="tms-map-text-route"
        style={{ fontSize: 16, textAlign: "center" }}
      >
        <strong style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
          <LegendPin label="A" type="origin" size={18} />{" "}
          <span>{stopInfo.pickup.label}</span>{" "}
          <span aria-hidden="true">→</span>{" "}
          <LegendPin label="B" type="destination" size={18} />{" "}
          <span>{stopInfo.delivery.label}</span>
        </strong>
        <p style={{ margin: "6px 0 2px" }}>
          <b>Điểm lấy hàng (A):</b> {stopInfo.pickup.address}
        </p>
        <p style={{ margin: "2px 0 0" }}>
          <b>Điểm giao hàng (B):</b> {stopInfo.delivery.address}
        </p>
      </div>
    ) : laneHeadingText ? (
      <div
        className="tms-map__fallback-route"
        data-testid="tms-map-text-route"
        style={{ fontSize: 16, textAlign: "center" }}
      >
        <strong>{laneHeadingText}</strong>
      </div>
    ) : null}
  </div>
);
