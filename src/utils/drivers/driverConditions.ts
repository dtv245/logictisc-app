/** Các điều kiện để một tài xế nhận chuyến, xếp theo thứ tự hiện trên hồ sơ. */
import { WEEKLY_WORK_MINUTES } from "@/constants/workHours";
import type { DriverAvailability } from "@/types/drivers/driver-profile.types";
import type { ConditionState } from "@/types/status.types";
import type { DriverPaperKind, PaperDue } from "@/utils/drivers/driverPapers";

export interface DriverCondition {
  kind: "availability" | "trip" | "week" | DriverPaperKind;
  state: ConditionState;
}

interface ConditionSource {
  availability?: DriverAvailability;
  hasOpenTrip: boolean;
  healthConclusion?: "FIT" | "UNFIT";
  papers: readonly { due: PaperDue; kind: DriverPaperKind }[];
  /** Chưa biết giờ làm (không có quyền xem chấm công hoặc tải lỗi) thì không đưa điều kiện này vào. */
  weekMinutes?: number;
}

const availabilityState = (availability?: DriverAvailability): ConditionState => {
  if (availability === "ON_LEAVE" || availability === "SUSPENDED") return "fail";
  return availability === "AVAILABLE" ? "ok" : "warn";
};

const paperState = ({ state }: PaperDue): ConditionState => {
  if (state === "over") return "fail";
  return state === "VALID" ? "ok" : "warn";
};

export const driverConditions = (source: ConditionSource): DriverCondition[] => [
  { kind: "availability", state: availabilityState(source.availability) },
  ...source.papers.map(({ due, kind }): DriverCondition => ({
    kind,
    state: kind === "HEALTH_CHECK" && source.healthConclusion === "UNFIT" ? "fail" : paperState(due),
  })),
  { kind: "trip", state: source.hasOpenTrip ? "warn" : "ok" },
  ...(source.weekMinutes === undefined
    ? []
    : [{ kind: "week" as const, state: source.weekMinutes >= WEEKLY_WORK_MINUTES ? "warn" as const : "ok" as const }]),
];
