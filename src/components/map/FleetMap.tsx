/** Bản đồ đội xe có khung riêng. Chọn một xe thì chỉ còn xe đó, trừ khi `keepsOthers`. */
import { Grid } from "antd";
import type { ReactNode } from "react";

import { FleetLayers } from "@/components/map/FleetLayers";
import { MapShell } from "@/components/map/MapShell";
import type { FleetRoute, FleetVehicle } from "@/types/tms-flow/fleet.types";
import type { MapPadding } from "@/utils/tms-flow/focusCamera";

const OVERLAY_SPACE = 360;
const NARROW_PADDING: MapPadding = { bottom: 72, left: 40, right: 56, top: 40 };

interface FleetMapProps {
  /** Thay cho bản đồ khi bản đồ không hiện được. */
  fallback?: ReactNode;
  /** Bản đồ nhỏ của một xe không có chỗ, cũng không cần chú thích màu. */
  hasLegend?: boolean;
  /** Chọn một xe thì các xe khác vẫn còn trên bản đồ. */
  keepsOthers?: boolean;
  onSelect: (truckId: string) => void;
  /** Thẻ của xe đang chọn, nằm bên trái bản đồ. */
  overlay?: ReactNode;
  routes: ReadonlyMap<string, FleetRoute>;
  selected?: FleetVehicle;
  testId?: string;
  vehicles: readonly FleetVehicle[];
  /** Đổi khi người dùng lọc, để bản đồ ôm lại các xe còn hiện. */
  viewKey?: string;
}

export const FleetMap = ({ fallback, keepsOthers = false, overlay, testId, ...layers }: FleetMapProps) => {
  const isWide = Grid.useBreakpoint().md === true;
  const padding: MapPadding = isWide
    ? { bottom: 80, left: overlay ? OVERLAY_SPACE : 96, right: 96, top: 60 }
    : NARROW_PADDING;

  return (
    <MapShell fallback={fallback} overlay={overlay} testId={testId}>
      <FleetLayers {...layers} others={keepsOthers ? "all" : "none"} padding={padding} />
    </MapShell>
  );
};
