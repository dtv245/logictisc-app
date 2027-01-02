/** Dấu xe trên bản đồ và trong danh sách: vòng tròn có hình xe tải, chấm ở góc mang màu tình trạng. */
import { theme } from "antd";
import { Truck } from "lucide-react";

import { MAP_VEHICLE_COLOR } from "@/lib/mapbox/mapIcons";
import type { FleetState } from "@/types/tms-flow/fleet.types";
import { isDarkTheme } from "@/utils/status/statusPalette";
import { fleetColor } from "@/utils/tms-flow/fleetPalette";

export const FleetDot = ({ state }: { state: FleetState }) => {
  const { token } = theme.useToken();
  return (
    <span aria-hidden="true" className="fleet-dot" style={{ background: MAP_VEHICLE_COLOR }}>
      <Truck />
      <span className="fleet-dot__state" style={{ background: fleetColor(state, isDarkTheme(token)) }} />
    </span>
  );
};
