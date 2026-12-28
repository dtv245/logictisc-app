/** Chuyến của hôm nay và lịch từng xe, suy ra từ điểm dừng, giờ dự kiến và đề xuất đang chờ duyệt. */
import type {
  OpenIncident,
  ScheduleBar,
  ScheduleBarKind,
  ScheduleLane,
  TodayTrip,
  TruckSchedule,
} from "@/types/dashboard/overview.types";
import type { DriverAttendanceOverviewRowView } from "@/types/drivers/driver-attendance.types";
import type { Load } from "@/types/loads/load.types";
import type { FleetVehicle, TripPlan } from "@/types/tms-flow/fleet.types";
import type { TmsAiSuggestion, TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import type { Trip } from "@/types/trips/trip.types";
import { isStatus } from "@/utils/status/statusMatch";
import { describeTripSituation } from "@/utils/trips/tripSituation";

const HOUR = 3_600_000;
/** Khung giờ làm việc luôn hiện trên lịch; chuyến ngoài khung thì lịch tự nới ra. */
const DAY_START = 8;
const DAY_END = 22;
/** Thanh ngắn hơn mức này thì không bấm được. */
const MIN_BAR_HOURS = 0.5;

const EMPTY_PLAN: TripPlan = { etas: [], stops: [] };

const startOfDay = (now: number): number => new Date(now).setHours(0, 0, 0, 0);
const endOfDay = (now: number): number => new Date(now).setHours(24, 0, 0, 0);
const timeOf = (value?: string | null): number | null => {
  const time = value ? Date.parse(value) : Number.NaN;
  return Number.isNaN(time) ? null : time;
};

export const isToday = (value: string | null | undefined, now: number): boolean => {
  const time = timeOf(value);
  return time !== null && time >= startOfDay(now) && time < endOfDay(now);
};

const plannedStart = ({ etas, stops }: TripPlan): string | null | undefined =>
  stops[0]?.appointmentStart ?? stops[0]?.appointmentEnd ?? etas[0]?.eta;

const toTodayTrip = (trip: Trip, plans: Readonly<Record<string, TripPlan>>): TodayTrip => {
  const plan = plans[String(trip.id)] ?? EMPTY_PLAN;
  return { ...plan, situation: describeTripSituation(plan.stops, plan.etas), trip };
};

const tripRank = ({ situation, trip }: TodayTrip): number => {
  if (situation.lateMinutes !== null) return 0;
  if (isStatus(trip.status, "in_progress")) return 1;
  return isStatus(trip.status, "planned") ? 3 : 2;
};

/**
 * Mọi chuyến đang mở, cộng chuyến chờ phát lệnh có giờ lấy đầu tiên từ hôm nay trở về trước.
 * Chuyến chờ phát lệnh chưa có giờ nào thì chỉ tính khi được tạo hôm nay.
 */
export const tripsOfToday = (
  open: readonly Trip[],
  planned: readonly Trip[],
  plans: Readonly<Record<string, TripPlan>>,
  now: number,
): TodayTrip[] => {
  const due = planned
    .map((trip) => toTodayTrip(trip, plans))
    .filter((item) => {
      const start = timeOf(plannedStart(item));
      return start === null ? isToday(item.trip.createdAt as string | undefined, now) : start < endOfDay(now);
    });
  return [...open.map((trip) => toTodayTrip(trip, plans)), ...due]
    .sort((left, right) => tripRank(left) - tripRank(right));
};

const tripStart = ({ etas, stops, trip }: TodayTrip): number | null =>
  timeOf(stops[0]?.arrivedAt)
  ?? timeOf(trip.dispatchedAt)
  ?? timeOf(plannedStart({ etas, stops }));

const tripEnd = ({ etas, stops, trip }: TodayTrip): number | null => {
  const last = stops[stops.length - 1];
  return timeOf(trip.completedAt)
    ?? timeOf(etas.find(({ stopId }) => stopId === last?.id)?.eta)
    ?? timeOf(last?.appointmentEnd)
    ?? timeOf(last?.appointmentStart);
};

const barKind = ({ situation, trip }: TodayTrip): ScheduleBarKind => {
  if (isStatus(trip.status, "completed")) return "done";
  if (isStatus(trip.status, "planned")) return "planned";
  return situation.lateMinutes === null ? "running" : "late";
};

/** Khoảng giờ trong hôm nay; ngoài hôm nay thì không có gì để vẽ. */
const hoursOfToday = (start: number | null, end: number | null, now: number): Pick<ScheduleBar, "end" | "start"> | null => {
  if (start === null) return null;
  const from = startOfDay(now);
  // Chưa biết giờ xong thì thanh kéo tới bây giờ, không đoán xa hơn.
  const finish = Math.max(end ?? now, start);
  if (finish < from || start >= endOfDay(now)) return null;
  const startHour = Math.max(0, (start - from) / HOUR);
  const endHour = Math.min(24, Math.max((finish - from) / HOUR, startHour + MIN_BAR_HOURS));
  return { end: endHour, start: Math.min(startHour, 24 - MIN_BAR_HOURS) };
};

const bestSuggestions = (suggestions: readonly TmsAiSuggestion[], loads: ReadonlyMap<string, Load>) => {
  const byLoad = new Map<string, TmsAiSuggestion>();
  for (const item of suggestions) {
    const current = byLoad.get(item.loadId ?? "");
    if (!current || (item.rank ?? 99) < (current.rank ?? 99)) byLoad.set(item.loadId ?? "", item);
  }
  return [...byLoad].flatMap(([loadId, suggestion]) => {
    const load = loads.get(loadId);
    return load ? [{ load, suggestion }] : [];
  });
};

/** Mỗi xe một hàng: chuyến hôm nay (kể cả chuyến đã xong) và chuyến đang được đề xuất. */
export const buildTruckSchedule = (
  vehicles: readonly FleetVehicle[],
  trips: readonly TodayTrip[],
  completed: readonly Trip[],
  suggestions: readonly TmsAiSuggestion[],
  waiting: readonly Load[],
  now: number,
): TruckSchedule => {
  const done = completed
    .filter((trip) => isToday(trip.completedAt, now))
    .map((trip) => toTodayTrip(trip, {}));
  const all = [...done, ...trips];
  const best = bestSuggestions(suggestions, new Map(waiting.map((load) => [load.id, load])));

  const lanes = vehicles.map((vehicle): ScheduleLane => {
    const own = all.filter(({ trip }) => trip.truckId === vehicle.truck.id);
    const tripBars = own.flatMap((item): ScheduleBar[] => {
      const hours = hoursOfToday(tripStart(item), tripEnd(item), now);
      return hours ? [{ ...hours, key: String(item.trip.id), kind: barKind(item), trip: item }] : [];
    });
    const suggestedBars = best
      .filter(({ suggestion }) => suggestion.truckId === vehicle.truck.id)
      .flatMap((item): ScheduleBar[] => {
        const { load, suggestion } = item;
        const hours = hoursOfToday(timeOf(load.requestedPickupDate), timeOf(load.requestedDeliveryDate), now);
        return hours ? [{ ...hours, key: suggestion.decisionId, kind: "suggested", suggestion: item }] : [];
      });
    return {
      bars: [...tripBars, ...suggestedBars],
      hasUntimedTrip: own.length > 0 && tripBars.length === 0,
      vehicle,
    };
  });

  const bars = lanes.flatMap((lane) => lane.bars);
  const even = (value: number, round: (hours: number) => number) => round(value / 2) * 2;
  return {
    from: Math.min(DAY_START, ...bars.map(({ start }) => even(start, Math.floor))),
    // Xe có việc đứng trước, trong từng nhóm giữ thứ tự của đội xe.
    lanes: [...lanes.filter(({ bars: own }) => own.length > 0), ...lanes.filter(({ bars: own }) => own.length === 0)],
    to: Math.max(DAY_END, ...bars.map(({ end }) => even(end, Math.ceil))),
  };
};

/** Sự cố chưa xử lý, mới nhất trước. */
export const openIncidents = (shipments: readonly TmsShipmentView[]): OpenIncident[] =>
  shipments
    .flatMap(({ raw, riskReasons = [] }) =>
      riskReasons
        .filter(({ code }) => code === "OPEN_EXCEPTION")
        .map((reason, index) => ({
          detectedAt: reason.detectedAt,
          id: reason.exceptionId ?? `${raw.id}-${index}`,
          load: raw,
          reason: reason.exceptionReason,
          type: reason.exceptionType,
        })))
    .sort((left, right) => (timeOf(right.detectedAt) ?? 0) - (timeOf(left.detectedAt) ?? 0));

export type DriverDayState = "onTrip" | "inShift" | "onBreak" | "finished" | "absent";

const DRIVER_ORDER: readonly DriverDayState[] = ["onTrip", "inShift", "onBreak", "finished", "absent"];

export interface DriverDay {
  row: DriverAttendanceOverviewRowView;
  state: DriverDayState;
  vehicle?: FleetVehicle;
}

const shiftState = (row: DriverAttendanceOverviewRowView): DriverDayState => {
  if (row.activeShiftStatus === "ON_BREAK") return "onBreak";
  if (row.activeShiftStatus === "OPEN") return "inShift";
  return row.completedShifts > 0 ? "finished" : "absent";
};

/** Tài xế chính của xe đang có chuyến là người đang chạy, kể cả khi quên chấm công. */
export const driversOfToday = (
  rows: readonly DriverAttendanceOverviewRowView[],
  vehicles: readonly FleetVehicle[],
): DriverDay[] =>
  rows
    .map((row): DriverDay => {
      const vehicle = vehicles.find(({ trip, truck }) => trip && truck.mainDriverId === row.driverId);
      return { row, state: vehicle ? "onTrip" : shiftState(row), vehicle };
    })
    .sort((left, right) => DRIVER_ORDER.indexOf(left.state) - DRIVER_ORDER.indexOf(right.state));

export const hasCheckedIn = ({ row }: DriverDay): boolean => row.activeShiftStatus !== null || row.totalShifts > 0;
