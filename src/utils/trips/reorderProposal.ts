/** So thứ tự điểm dừng đang chạy với thứ tự backend tính thử, và chỉ giữ lại khi đáng để đổi. */
import type { RoutePreviewView } from "@/types/handoff.generated";
import type { StopEta } from "@/types/trips/tripPlanning.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { isLockedStop, sameOrder } from "@/utils/trips/stopReorder";

/** Điểm cuối phải sớm hơn từng này phút thì mới gợi ý. Mốc tạm chọn. */
export const MIN_SAVED_MINUTES = 5;

/** Ít điểm chưa xong hơn mức này thì không có gì để đổi chỗ. */
export const MIN_OPEN_STOPS = 3;

/** Phần còn lại của chuyến theo một thứ tự. */
export interface RouteOutcome {
  driveSeconds: number | null;
  /** Giờ đến điểm cuối. */
  eta: string;
  meters: number | null;
}

export interface ReorderProposal {
  after: RouteOutcome;
  before: RouteOutcome;
  limitations: string[];
  /** Điểm được đưa lên trước và điểm đang đứng ở chỗ đó. */
  moved: { from: TripStopExecution; to: TripStopExecution };
  savedMinutes: number;
  stops: TripStopExecution[];
}

const sumKnown = (values: ReadonlyArray<number | null | undefined>): number | null => {
  const known = values.filter((value): value is number => typeof value === "number");
  return known.length > 0 ? known.reduce((sum, value) => sum + value, 0) : null;
};

/** `etas` là giờ dự kiến của thứ tự hiện tại, lấy cùng lúc với `preview`. */
export const buildReorderProposal = (
  stops: readonly TripStopExecution[],
  etas: readonly StopEta[],
  preview: RoutePreviewView | undefined,
): ReorderProposal | null => {
  if (!preview?.feasible || !preview.proposedOrder) return null;

  const plans = [...preview.proposedOrder].sort(
    (left, right) => (left.proposedSequence ?? 0) - (right.proposedSequence ?? 0),
  );
  const proposed = plans.flatMap(({ stopId }) => stops.find((stop) => stop.id === stopId) ?? []);
  // Chuyến đã thêm bớt điểm, hoặc xe vừa đến một điểm, sau lúc tính.
  if (proposed.length !== stops.length || sameOrder(stops, proposed)) return null;
  if (stops.some((stop, index) => isLockedStop(stop) && proposed[index].id !== stop.id)) return null;

  const before = etas.find(({ stopId }) => stopId === stops[stops.length - 1].id)?.eta;
  const after = plans[plans.length - 1].eta;
  if (!before || !after) return null;
  const savedMinutes = Math.round((new Date(before).getTime() - new Date(after).getTime()) / 60_000);
  if (!(savedMinutes >= MIN_SAVED_MINUTES)) return null;

  const firstChange = stops.findIndex((stop, index) => stop.id !== proposed[index].id);
  return {
    after: {
      driveSeconds: preview.totals?.travelSeconds ?? null,
      eta: after,
      meters: preview.totals?.distanceMeters ?? null,
    },
    before: {
      driveSeconds: sumKnown(etas.map(({ travelSecondsFromPrevious }) => travelSecondsFromPrevious)),
      eta: before,
      meters: sumKnown(etas.map(({ distanceMetersFromPrevious }) => distanceMetersFromPrevious)),
    },
    limitations: preview.limitations ?? [],
    moved: { from: proposed[firstChange], to: stops[firstChange] },
    savedMinutes,
    stops: proposed,
  };
};
