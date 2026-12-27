/** Màu đặc của từng tình trạng xe, dùng chung cho dấu xe, tuyến đường, danh sách và chú thích. */
import { MAP_ICON_PALETTE, type MapIconColorKey } from "@/lib/mapbox/mapIcons";
import type { FleetState } from "@/types/tms-flow/fleet.types";

export const FLEET_STATES: readonly FleetState[] = ["late", "running", "available", "maintenance", "stopped"];

const STATE_COLOR: Record<FleetState, MapIconColorKey> = {
  available: "available",
  late: "delayed",
  maintenance: "maintenance",
  running: "moving",
  stopped: "inactive",
};

export const fleetColor = (state: FleetState, isDark: boolean): string =>
  MAP_ICON_PALETTE[STATE_COLOR[state]][isDark ? "dark" : "light"];
