/**
 * Các điều kiện của một đề xuất xe mà app đối chiếu được trước khi duyệt.
 *
 * Backend chỉ đưa vào đề xuất những xe trống, có vị trí, tài xế đang làm việc, đủ giờ lái và đến
 * kịp giờ giao; tải trọng và biển báo hàng nguy hiểm thì chỉ kiểm lúc duyệt, nên báo trước ở đây.
 */
import type { DriverComplianceStatusView, DriverProfileSummaryView } from "@/types/drivers/driver-profile.types";
import type { Load } from "@/types/loads/load.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { lbsToKg } from "@/utils/loads/loadUnits";
import { isStatus } from "@/utils/status/statusMatch";

export type DispatchCheckState = "pass" | "warning" | "blocked" | "later";

export type DispatchCheckName =
  | "driver" | "license" | "health" | "hazmat" | "truck" | "position" | "driving" | "deadline" | "capacity" | "overlap";

export interface DispatchCheck {
  name: DispatchCheckName;
  state: DispatchCheckState;
  /** Khoá trong `dispatchBoard.checks.details`. */
  detail: string;
  /** Số và ngày thô; nơi hiển thị tự định dạng. */
  values?: { capacity?: number; date?: string; driver?: string; hours?: number; time?: string; weight?: number };
}

interface DispatchCheckInput {
  /** Bỏ trống khi không có quyền xem hồ sơ tài xế hoặc chưa tải được. */
  driver?: DriverProfileSummaryView;
  load: Load;
  suggestion: TmsAiSuggestion;
  truck?: TruckResponse;
}

/** Giờ giao dự kiến backend ghi ở đầu lời giải thích theo công thức: "ETA 2026-11-20T17:59:18Z; …". */
export const suggestionEta = ({ reasoning }: TmsAiSuggestion): string | null =>
  /^ETA (\d{4}-\d{2}-\d{2}T[\d:.]+(?:Z|[+-]\d{2}:?\d{2}))/u.exec(reasoning)?.[1] ?? null;

/** Lời giải thích do AI viết; `DETERMINISTIC` là câu của công thức. */
export const isWrittenByAi = ({ confidence }: TmsAiSuggestion): boolean =>
  Boolean(confidence) && !isStatus(confidence, "DETERMINISTIC");

export const loadWeightKg = ({ weightLbs }: Load): number | null => (weightLbs ? lbsToKg(weightLbs) : null);

const paperCheck = (
  name: "license" | "health",
  status: DriverComplianceStatusView,
  expiryDate: string | undefined,
): DispatchCheck => {
  if (!status.hasActiveRecord) return { name, state: "warning", detail: "noRecord" };
  switch (status.expiryStatus) {
    case "EXPIRED":
      return { name, state: "warning", detail: "expired" };
    case "EXPIRING_SOON":
      return expiryDate
        ? { name, state: "warning", detail: "expiringOn", values: { date: expiryDate } }
        : { name, state: "warning", detail: "expiring" };
    default:
      return { name, state: "pass", detail: "valid" };
  }
};

const capacityCheck = (load: Load, truck: TruckResponse): DispatchCheck => {
  const weight = loadWeightKg(load);
  const capacity = truck.vehicleCapacity;
  if (weight === null) return { name: "capacity", state: "warning", detail: "weightUnknown" };
  if (!capacity) return { name: "capacity", state: "warning", detail: "capacityUnknown" };
  return weight > capacity
    ? { name: "capacity", state: "blocked", detail: "capacityOver", values: { capacity, weight } }
    : { name: "capacity", state: "pass", detail: "capacityOk", values: { capacity, weight } };
};

const hazmatCheck = (load: Load, truck: TruckResponse): DispatchCheck => {
  if (!load.isHazmat) return { name: "hazmat", state: "pass", detail: "notHazmat" };
  return truck.isHazmatPlacarded
    ? { name: "hazmat", state: "pass", detail: "hazmatOk" }
    : { name: "hazmat", state: "blocked", detail: "hazmatMissing" };
};

export const dispatchChecks = ({ driver, load, suggestion, truck }: DispatchCheckInput): DispatchCheck[] => {
  const hours = suggestion.metrics?.hosRemainingHours;
  const eta = suggestionEta(suggestion);
  const expiryOf = (type: "LICENSE" | "HEALTH_CHECK") =>
    driver?.upcomingExpirations.find((item) => item.type === type)?.expiryDate;

  return [
    { name: "driver", state: "pass", detail: "driverActive", values: { driver: suggestion.driverName ?? "" } },
    ...(driver
      ? [
          paperCheck("license", driver.license, expiryOf("LICENSE")),
          paperCheck("health", driver.healthCheck, expiryOf("HEALTH_CHECK")),
        ]
      : []),
    ...(truck
      ? [
          hazmatCheck(load, truck),
          isStatus(truck.status, "AVAILABLE")
            ? ({ name: "truck", state: "pass", detail: "truckAvailable" } as const)
            : ({ name: "truck", state: "blocked", detail: "truckBusy" } as const),
        ]
      : []),
    { name: "position", state: "pass", detail: "positionKnown" },
    hours == null
      ? { name: "driving", state: "pass", detail: "drivingOk" }
      : { name: "driving", state: "pass", detail: "drivingLeft", values: { hours } },
    eta
      ? { name: "deadline", state: "pass", detail: "deadlineAt", values: { time: eta } }
      : { name: "deadline", state: "pass", detail: "deadlineOk" },
    ...(truck ? [capacityCheck(load, truck)] : []),
    { name: "overlap", state: "later", detail: "overlapLater" },
  ];
};

/** Xe mà backend chắc chắn từ chối lúc duyệt: quá tải, thiếu biển báo hoặc không còn trống. */
export const isTruckBlocked = (load: Load, truck: TruckResponse | undefined): boolean =>
  truck !== undefined
  && (capacityCheck(load, truck).state === "blocked"
    || hazmatCheck(load, truck).state === "blocked"
    || !isStatus(truck.status, "AVAILABLE"));
