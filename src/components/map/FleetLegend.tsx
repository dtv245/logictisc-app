/** Chú thích màu xe và hai kiểu nét của tuyến đường. */
import { theme } from "antd";
import { useTranslation } from "react-i18next";

import { isDarkTheme } from "@/utils/status/statusPalette";
import { FLEET_STATES, fleetColor } from "@/utils/tms-flow/fleetPalette";

export const FleetLegend = () => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const isDark = isDarkTheme(token);
  const lineColor = fleetColor("running", isDark);

  return (
    <ul aria-label={t("fleetMap.legend.title")} className="fleet-legend">
      {FLEET_STATES.map((state) => (
        <li key={state}>
          <span aria-hidden="true" className="fleet-legend__dot" style={{ background: fleetColor(state, isDark) }} />
          {t(`fleetMap.legend.${state}`)}
        </li>
      ))}
      <li>
        <span aria-hidden="true" className="fleet-legend__line" style={{ borderTopColor: lineColor }} />
        {t("fleetMap.legend.done")}
      </li>
      <li>
        <span
          aria-hidden="true"
          className="fleet-legend__line fleet-legend__line--dotted"
          style={{ borderTopColor: lineColor }}
        />
        {t("fleetMap.legend.remaining")}
      </li>
    </ul>
  );
};
