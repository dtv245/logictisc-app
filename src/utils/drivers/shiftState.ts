/** Tình trạng của một ca làm, để ghi trong bảng chấm công. */
import type { AttendanceShiftView } from "@/types/drivers/driver-attendance.types";
import type { StatusTone } from "@/types/status.types";

export type ShiftState = "finished" | "full" | "missingOut" | "onBreak" | "voided" | "working";

export const SHIFT_TONES: Readonly<Record<ShiftState, StatusTone>> = {
  finished: "success",
  full: "success",
  missingOut: "urgent",
  onBreak: "warning",
  voided: "neutral",
  working: "processing",
};

/** Ca mở lâu hơn chừng này là tài xế quên chấm giờ ra, không phải vẫn đang làm. */
const FORGOTTEN_AFTER_MS = 16 * 3_600_000;

export const isCheckOutForgotten = (checkInAt: string, now: number): boolean =>
  now - Date.parse(checkInAt) > FORGOTTEN_AFTER_MS;

/** Lúc chuyến cuối của ca kết thúc, để gợi ý giờ ra cho ca quên chấm. */
export const lastTripOfShift = <TTrip extends { completedAt?: string | null }>(
  trips: readonly TTrip[],
  checkInAt: string,
): (TTrip & { completedAt: string }) | undefined => {
  const start = Date.parse(checkInAt);
  return trips
    .filter((trip): trip is TTrip & { completedAt: string } => {
      const end = Date.parse(trip.completedAt ?? "");
      return end > start && end - start <= FORGOTTEN_AFTER_MS;
    })
    .sort((left, right) => Date.parse(right.completedAt) - Date.parse(left.completedAt))[0];
};

export const shiftState = (
  { checkInAt, netWorkMinutes, standardShiftMinutes, status }: AttendanceShiftView,
  now: Date,
): ShiftState => {
  if (status === "VOIDED") return "voided";
  if (status === "COMPLETED") return netWorkMinutes >= standardShiftMinutes ? "full" : "finished";
  if (isCheckOutForgotten(checkInAt, now.getTime())) return "missingOut";
  return status === "ON_BREAK" ? "onBreak" : "working";
};
