/** Việc cần làm của điều phối viên, gộp từ những dữ liệu backend đang có. Việc gấp nhất đứng đầu. */
import { TMS_RISK_WINDOW_HOURS } from "@/constants/tms";
import type { OverviewTask } from "@/types/dashboard/overview.types";
import type { DriverAttendanceOverviewRowView } from "@/types/drivers/driver-attendance.types";
import type { DriverExpiringItemView } from "@/types/drivers/driver-profile.types";
import type { Load } from "@/types/loads/load.types";
import type { StatusTone } from "@/types/status.types";
import type { FleetVehicle } from "@/types/tms-flow/fleet.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import { expiryTone } from "@/utils/drivers/driverPapers";
import { loadAlert } from "@/utils/loads/loadListRow";

/** Giấy tờ còn hạn lâu hơn mức này chỉ nằm ở thẻ "Giấy tờ đến hạn". */
const EXPIRING_TASK_DAYS = 7;
/** Ca dài hơn mức này gần như chắc chắn là quên chấm ra. */
const FORGOTTEN_SHIFT_HOURS = 16;

const TONE_ORDER: readonly StatusTone[] = ["error", "urgent", "warning", "processing"];

interface TaskSources {
  attendance: readonly DriverAttendanceOverviewRowView[];
  expiring: readonly DriverExpiringItemView[];
  now: number;
  /** Đơn có nguy cơ, gồm cả đơn đã có xe. */
  risky: readonly Load[];
  suggestions: readonly TmsAiSuggestion[];
  vehicles: readonly FleetVehicle[];
  waiting: readonly Load[];
}

/** Số phút tới giờ lấy, âm khi đã quá giờ; `null` khi còn xa hoặc chưa có giờ lấy. */
const pickupMinutes = (load: Load, now: number): number | null => {
  const minutes = load.requestedPickupDate
    ? Math.floor((Date.parse(load.requestedPickupDate) - now) / 60_000)
    : Number.NaN;
  return minutes <= TMS_RISK_WINDOW_HOURS * 60 ? minutes : null;
};

/** Đơn chưa có xe đã tới hoặc sắp tới giờ lấy và đủ thông tin để xếp xe; gần giờ nhất đứng đầu. */
export const urgentWaitingLoads = (waiting: readonly Load[], now: number): { load: Load; minutes: number }[] =>
  waiting
    .flatMap((load) => {
      const minutes = load.weightLbs ? pickupMinutes(load, now) : null;
      return minutes === null ? [] : [{ load, minutes }];
    })
    .sort((left, right) => left.minutes - right.minutes);

export const buildTasks = ({
  attendance,
  expiring,
  now,
  risky,
  suggestions,
  vehicles,
  waiting,
}: TaskSources): OverviewTask[] => {
  const tasks: OverviewTask[] = [];
  const lateVehicles = vehicles.filter(({ state, trip }) => trip && state === "late");
  for (const vehicle of lateVehicles) {
    tasks.push({ key: `late-${vehicle.truck.id}`, kind: "lateTrip", tone: "error", vehicle });
  }

  const urgent = urgentWaitingLoads(waiting, now);
  if (urgent.length > 0) {
    const minutesToPickup = urgent[0].minutes;
    tasks.push({
      hasSuggestion: suggestions.some(({ loadId }) => urgent.some(({ load }) => load.id === loadId)),
      key: "waiting",
      kind: "waitingLoads",
      loads: urgent.map(({ load }) => load),
      minutesToPickup,
      tone: minutesToPickup < 0 ? "error" : "urgent",
    });
  }

  // Đơn đi trên chuyến trễ, đơn chờ xe đã có dòng riêng ở trên.
  const covered = new Set([
    ...lateVehicles.flatMap(({ stops }) => stops.map(({ loadId }) => loadId)),
    ...waiting.map(({ id }) => id),
  ]);
  for (const load of risky) {
    const alert = covered.has(load.id) ? null : loadAlert(load, false, now);
    if (alert?.kind === "deliveryLate" || alert?.kind === "pickupLate") {
      tasks.push({
        key: `overdue-${load.id}`,
        kind: "overdueLoad",
        load,
        minutes: alert.minutes,
        overdue: alert.kind === "deliveryLate" ? "delivery" : "pickup",
        tone: "error",
      });
    }
  }

  for (const load of waiting) {
    if (!load.weightLbs) tasks.push({ key: `weight-${load.id}`, kind: "missingWeight", load, tone: "warning" });
  }

  const urgentIds = new Set(urgent.map(({ load }) => load.id));
  const seen = new Set<string>();
  for (const suggestion of [...suggestions].sort((left, right) => (left.rank ?? 99) - (right.rank ?? 99))) {
    const load = waiting.find(({ id }) => id === suggestion.loadId);
    if (!load || urgentIds.has(load.id) || seen.has(load.id)) continue;
    seen.add(load.id);
    tasks.push({ key: `suggestion-${load.id}`, kind: "suggestion", load, suggestion, tone: "processing" });
  }

  for (const item of expiring) {
    if (item.daysUntilExpiry > EXPIRING_TASK_DAYS) continue;
    tasks.push({ item, key: `expiring-${item.itemId}-${item.type}`, kind: "expiring", tone: expiryTone(item.daysUntilExpiry) });
  }

  for (const row of attendance) {
    const startedAt = row.activeShiftCheckInAt ? Date.parse(row.activeShiftCheckInAt) : now;
    if (now - startedAt <= FORGOTTEN_SHIFT_HOURS * 3_600_000) continue;
    tasks.push({ key: `shift-${row.driverId}`, kind: "openShift", row, tone: "warning" });
  }

  return tasks.sort((left, right) => TONE_ORDER.indexOf(left.tone) - TONE_ORDER.indexOf(right.tone));
};
