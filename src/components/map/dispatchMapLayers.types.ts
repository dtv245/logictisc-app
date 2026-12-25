import type { DispatchMapVehicleInput, MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import type { DispatchLoadStopSource } from "@/utils/tms-flow/mapboxLoadStops";

export interface DispatchMapLayersProps {
  load?: DispatchLoadStopSource | null;
  vehicles: readonly DispatchMapVehicleInput[];
  routeCoordinates: readonly MapboxLngLat[];
  isRouteLoading?: boolean;
  isRouteError?: boolean;
  isFallbackStraightLine?: boolean;
  focusVehicleId?: string | null;
  focusVehicleNumber?: string | null;
  distanceMeters?: number | null;
  durationSeconds?: number | null;
  onVehicleSelect?: (id: string) => void;
  /** Layer-id prefix so screens sharing the map never remove each other. */
  layerPrefix?: string;
  /** Nếu true, ưu tiên camera tập trung vào xe được focus thay vì fitBounds toàn tuyến */
  autoFitVehicle?: boolean;
  /**
   * Other vehicles while one is focused: "dim" (faint, no label; Duyệt AI, Theo dõi xe)
   * or "hide" once a load is open (Điều phối).
   */
  otherVehicles?: "dim" | "hide";
  /** Keep a moving vehicle route anchored at its current position instead of the saved pickup. */
  anchorOriginToPickup?: boolean;
}
