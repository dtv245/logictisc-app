/** Vòng tròn có hình xe tải, màu theo tình trạng xe. */
import { TruckFilled } from "@ant-design/icons";
import { theme } from "antd";

import type { FleetState } from "@/types/tms-flow/fleet.types";
import { fleetColor } from "@/utils/tms-flow/fleetPalette";
import { isDarkTheme } from "@/utils/status/statusPalette";

export const FleetDot = ({ state }: { state: FleetState }) => {
  const { token } = theme.useToken();
  const isDark = isDarkTheme(token);
  return (
    <span
      aria-hidden="true"
      className={isDark || state === "maintenance" ? "fleet-dot fleet-dot--dark-icon" : "fleet-dot"}
      style={{ background: fleetColor(state, isDark) }}
    >
      <TruckFilled />
    </span>
  );
};
