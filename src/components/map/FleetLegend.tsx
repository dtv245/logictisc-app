/** Chú thích chấm trạng thái của xe, kèm hai màu của tuyến đường ở bản đồ có xe đang chạy. */
import { theme } from "antd";
import { useTranslation } from "react-i18next";

import { MAP_ROUTE_COLOR, MAP_ROUTE_DONE_COLOR, MAP_ROUTE_PROPOSED_COLOR } from "@/lib/mapbox/mapIcons";
import { isDarkTheme } from "@/utils/status/statusPalette";
import { FLEET_STATES, fleetColor } from "@/utils/tms-flow/fleetPalette";

interface FleetLegendProps {
  /** Đang hiện thêm tuyến theo thứ tự điểm dừng được đề xuất. */
  hasProposal?: boolean;
  hasRoutes?: boolean;
}

export const FleetLegend = ({ hasProposal = false, hasRoutes = true }: FleetLegendProps) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const isDark = isDarkTheme(token);

  return (
    <ul aria-label={t("fleetMap.legend.title")} className="fleet-legend">
      {FLEET_STATES.map((state) => (
        <li key={state}>
          <span aria-hidden="true" className="fleet-legend__dot" style={{ background: fleetColor(state, isDark) }} />
          {t(`fleetMap.legend.${state}`)}
        </li>
      ))}
      {hasRoutes ? (
        <>
          <li>
            <span aria-hidden="true" className="fleet-legend__line" style={{ borderTopColor: MAP_ROUTE_DONE_COLOR }} />
            {t("fleetMap.legend.done")}
          </li>
          <li>
            <span aria-hidden="true" className="fleet-legend__line" style={{ borderTopColor: MAP_ROUTE_COLOR }} />
            {t("fleetMap.legend.remaining")}
          </li>
          {hasProposal ? (
            <li>
              <span
                aria-hidden="true"
                className="fleet-legend__line"
                style={{ borderTopColor: MAP_ROUTE_PROPOSED_COLOR[isDark ? "dark" : "light"] }}
              />
              {t("fleetMap.legend.proposed")}
            </li>
          ) : null}
        </>
      ) : null}
    </ul>
  );
};
