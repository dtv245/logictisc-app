/** Số liệu của màn Tổng quan: chuyến và lịch xe hôm nay, việc cần làm, sự cố. */
import type { DriverAttendanceOverviewRowView } from "@/types/drivers/driver-attendance.types";
import type { DriverExpiringItemView } from "@/types/drivers/driver-profile.types";
import type { Load } from "@/types/loads/load.types";
import type { StatusTone } from "@/types/status.types";
import type { FleetVehicle, TripPlan } from "@/types/tms-flow/fleet.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TripSituation } from "@/utils/trips/tripSituation";

/** Tình trạng tải của một thẻ. Còn số cũ thì thẻ vẫn hiện, không báo lỗi. */
export interface CardState {
  error?: unknown;
  isLoading: boolean;
  refetch: () => void;
}

export interface TodayTrip extends TripPlan {
  situation: TripSituation;
  trip: Trip;
}

export interface OpenIncident {
  detectedAt?: string | null;
  id: string;
  load: Load;
  reason?: string | null;
  type?: string | null;
}

export type OverviewTask = { key: string; tone: StatusTone } & (
  | { kind: "lateTrip"; vehicle: FleetVehicle }
  | { kind: "waitingLoads"; hasSuggestion: boolean; loads: Load[]; minutesToPickup: number }
  | { kind: "overdueLoad"; load: Load; minutes: number; overdue: "delivery" | "pickup" }
  | { kind: "missingWeight"; load: Load }
  | { kind: "suggestion"; load: Load; suggestion: TmsAiSuggestion }
  | { kind: "expiring"; item: DriverExpiringItemView }
  | { kind: "openShift"; row: DriverAttendanceOverviewRowView }
);

export type ScheduleBarKind = "done" | "late" | "planned" | "running" | "suggested";

export interface ScheduleBar {
  /** Giờ trong ngày, đã cắt trong khoảng 0 đến 24. */
  end: number;
  key: string;
  kind: ScheduleBarKind;
  start: number;
  suggestion?: { load: Load; suggestion: TmsAiSuggestion };
  trip?: TodayTrip;
}

export interface ScheduleLane {
  bars: ScheduleBar[];
  /** Có chuyến mở nhưng không điểm nào có giờ, nên không vẽ được thanh. */
  hasUntimedTrip: boolean;
  vehicle: FleetVehicle;
}

export interface TruckSchedule {
  from: number;
  lanes: ScheduleLane[];
  to: number;
}
