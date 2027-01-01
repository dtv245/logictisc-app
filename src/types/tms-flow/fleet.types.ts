/** Đội xe trên bản đồ: xe, chuyến xe đang chạy và đường đi của chuyến. */
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import type { Trip } from "@/types/trips/trip.types";
import type { StopEta } from "@/types/trips/tripPlanning.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import type { TripSituation } from "@/utils/trips/tripSituation";

export type FleetGroup = "running" | "free" | "stopped";
export type FleetFilter = "all" | FleetGroup;
export type FleetState = "late" | "running" | "available" | "maintenance" | "stopped";

/** Điểm dừng và giờ dự kiến của một chuyến; giờ dự kiến để trống khi backend chưa tính được. */
export interface TripPlan {
  etas: StopEta[];
  /** Số phút xếp dỡ mỗi điểm mà backend dùng để tính giờ dự kiến. */
  serviceMinutes?: number;
  stops: TripStopExecution[];
}

export interface FleetVehicle {
  etas: StopEta[];
  group: FleetGroup;
  plate: string;
  position: MapboxLngLat | null;
  serviceMinutes?: number;
  situation: TripSituation;
  state: FleetState;
  stops: TripStopExecution[];
  trip?: Trip;
  truck: TruckResponse;
}

export interface FleetRoute {
  done: MapboxLngLat[];
  remaining: MapboxLngLat[];
  /** Chưa lấy được đường bộ nên nối thẳng các điểm dừng. */
  isReference: boolean;
  /** Chỉ có khi biết đường bộ và xe đang ở trên đường đó. */
  remainingKm: number | null;
  totalKm: number | null;
}
