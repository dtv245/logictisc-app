import dayjs, { type Dayjs } from "dayjs";

import type {
  AttendanceRangePreset,
  AttendanceShiftStatus,
} from "@/types/drivers/driver-attendance.types";

export const ATTENDANCE_TIME_ZONE = "Asia/Ho_Chi_Minh";

export interface AttendanceDateRange {
  from: string;
  to: string;
}

const pad = (value: number): string => String(value).padStart(2, "0");

export const formatDateInZone = (value: Date | string, timeZone: string): string => {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${read("year")}-${read("month")}-${read("day")}`;
};

export const formatTimeInZone = (
  value: Date | string | null | undefined,
  timeZone: string,
  locale = "vi",
): string => {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
};

export const formatDateTimeInZone = (
  value: Date | string | null | undefined,
  timeZone: string,
  locale = "vi",
): string => {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
};

export const addDays = (date: string, days: number): string => {
  const [year, month, day] = date.split("-").map(Number);
  const cursor = new Date(Date.UTC(year, month - 1, day));
  cursor.setUTCDate(cursor.getUTCDate() + days);
  return `${cursor.getUTCFullYear()}-${pad(cursor.getUTCMonth() + 1)}-${pad(cursor.getUTCDate())}`;
};

export const resolvePresetRange = (
  preset: Exclude<AttendanceRangePreset, "custom">,
  timeZone: string = ATTENDANCE_TIME_ZONE,
  now: Date = new Date(),
): AttendanceDateRange => {
  const today = formatDateInZone(now, timeZone);
  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "thisWeek": {
      const [year, month, day] = today.split("-").map(Number);
      const localDate = new Date(Date.UTC(year, month - 1, day));
      const weekday = localDate.getUTCDay(); // 0 = Sunday
      const offsetToMonday = weekday === 0 ? 6 : weekday - 1;
      const from = addDays(today, -offsetToMonday);
      const to = addDays(from, 6);
      return { from, to };
    }
    case "thisMonth": {
      const [year, month] = today.split("-").map(Number);
      const from = `${year}-${pad(month)}-01`;
      const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
      const to = `${year}-${pad(month)}-${pad(lastDay)}`;
      return { from, to };
    }
    case "last7Days":
    default:
      return { from: addDays(today, -6), to: today };
  }
};

export const shiftStatusTone = (
  status: AttendanceShiftStatus,
): "success" | "processing" | "warning" | "error" | "neutral" => {
  switch (status) {
    case "OPEN":
      return "processing";
    case "ON_BREAK":
      return "warning";
    case "COMPLETED":
      return "success";
    case "VOIDED":
    default:
      return "neutral";
  }
};

export const toZonedDayjs = (iso: string | null | undefined, timeZone: string): Dayjs | undefined => {
  if (!iso) return undefined;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return undefined;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00";
  const parsed = dayjs(
    `${read("year")}-${read("month")}-${read("day")}T${read("hour")}:${read("minute")}:${read("second")}`,
  );
  return parsed.isValid() ? parsed : undefined;
};

/** Serializes a wall-clock Dayjs value in the attendance timezone as an offset ISO instant. */
export const toAttendanceApiInstant = (value: Dayjs, timeZone: string): string =>
  timeZone === ATTENDANCE_TIME_ZONE
    ? value.format("YYYY-MM-DDTHH:mm:ss[+07:00]")
    : value.format("YYYY-MM-DDTHH:mm:ssZ");
