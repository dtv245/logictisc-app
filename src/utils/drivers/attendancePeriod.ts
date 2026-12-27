/** Tuần (từ thứ Hai) hoặc tháng đang xem ở màn Chấm công. Ngày ghi dạng YYYY-MM-DD theo giờ Việt Nam. */
import { ATTENDANCE_TIME_ZONE, addDays, resolvePresetRange, type AttendanceDateRange } from "@/utils/drivers/attendance";

export type AttendanceUnit = "month" | "week";

export interface AttendancePeriod extends AttendanceDateRange {
  unit: AttendanceUnit;
}

/** Tuần hoặc tháng có chứa `date`. */
export const periodAt = (unit: AttendanceUnit, date: string): AttendancePeriod => ({
  unit,
  ...resolvePresetRange(unit === "week" ? "thisWeek" : "thisMonth", ATTENDANCE_TIME_ZONE, new Date(`${date}T12:00:00+07:00`)),
});

export const previousPeriod = ({ from, unit }: AttendancePeriod) => periodAt(unit, addDays(from, -1));
export const nextPeriod = ({ to, unit }: AttendancePeriod) => periodAt(unit, addDays(to, 1));

export const periodDays = ({ from, to }: AttendanceDateRange): string[] => {
  const days: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
};
