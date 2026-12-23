import { useTranslation } from "react-i18next";

import { LegendPin, LegendRouteLine, LegendTruck } from "@/components/map/MapLegendIcons";

/** Chú giải ký hiệu trên bản đồ. */
export const TmsMapLegend = () => {
  const { t } = useTranslation();

  return (
    <div
      className="tms-map__legend-card"
      data-testid="dispatch-map-legend"
      aria-label={t("tmsDispatch.map.legend")}
    >
      <div className="tms-map__legend-items">
        <span className="tms-map__legend-item">
          <LegendPin label="A" type="origin" size={16} />
          <span>{t("tmsDispatch.map.origin")}</span>
        </span>
        <span className="tms-map__legend-item">
          <LegendPin label="B" type="destination" size={16} />
          <span>{t("tmsDispatch.map.destination")}</span>
        </span>
        <span className="tms-map__legend-item">
          <LegendTruck variant="selected" size={18} />
          <span>{t("tmsDispatch.map.legendVehicleLocation")}</span>
        </span>
        <span className="tms-map__legend-item">
          <LegendRouteLine color="#1a73e8" />
          <span>Tuyến đường</span>
        </span>
      </div>
      <p className="tms-map__disclaimer">{t("tmsDispatch.map.disclaimer")}</p>
    </div>
  );
};
