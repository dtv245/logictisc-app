import dayjs, { type Dayjs } from "dayjs";

import type {
  AttendanceAdjustmentStatus,
  AttendanceRangePreset,
  AttendanceShiftSource,
  AttendanceShiftStatus,
  AttendanceShiftView,
  AttendanceBreakView,
} from "@/types/drivers/driver-attendance.types";

export const ATTENDANCE_TIME_ZONE = "Asia/Ho_Chi_Minh";

export interface AttendanceDateRange {
  from: string;
  to: string;
}

export interface AttendanceTimelineSegment {
  key: string;
  kind: "work" | "overtime" | "break";
  /** Minutes from 00:00 of the shift work date, clipped to [0, 1440]. */
  startMinute: number;
  endMinute: number;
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

export const formatDurationMinutes = (
  value: number | null | undefined,
  locale = "vi",
): string => {
  const total = Math.max(0, Math.round(Number(value) || 0));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (locale.startsWith("en")) {
    if (hours === 0) return `${minutes}m`;
    return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
  }
  if (hours === 0) return `${minutes} phút`;
  return minutes === 0 ? `${hours} giờ` : `${hours} giờ ${minutes} phút`;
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

const localParts = (iso: string, timeZone: string) => {
  const date = new Date(iso);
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
    Number(parts.find((part) => part.type === type)?.value ?? "0");
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: read("hour") % 24,
    minute: read("minute"),
    second: read("second"),
  };
};

/** Converts an instant to minutes relative to 00:00 of `workDate` in `timeZone`. */
const minutesSinceWorkDate = (iso: string, workDate: string, timeZone: string): number => {
  const parts = localParts(iso, timeZone);
  const [workYear, workMonth, workDay] = workDate.split("-").map(Number);
  const localDayUtc = Date.UTC(parts.year, parts.month - 1, parts.day);
  const workDayUtc = Date.UTC(workYear, workMonth - 1, workDay);
  const dayOffset = Math.round((localDayUtc - workDayUtc) / 86_400_000);
  return (
    dayOffset * 1440 +
    parts.hour * 60 +
    parts.minute +
    parts.second / 60
  );
};

const clipInterval = (
  start: number,
  end: number,
  lower: number,
  upper: number,
): { start: number; end: number } | null => {
  const clippedStart = Math.max(start, lower);
  const clippedEnd = Math.min(end, upper);
  if (clippedEnd <= clippedStart) return null;
  return { start: clippedStart, end: clippedEnd };
};

const subtractIntervals = (
  base: { start: number; end: number }[],
  cuts: { start: number; end: number }[],
): { start: number; end: number }[] => {
  let result = [...base];
  for (const cut of cuts) {
    const next: { start: number; end: number }[] = [];
    for (const interval of result) {
      if (cut.end <= interval.start || cut.start >= interval.end) {
        next.push(interval);
        continue;
      }
      if (cut.start > interval.start) {
        next.push({ start: interval.start, end: cut.start });
      }
      if (cut.end < interval.end) {
        next.push({ start: cut.end, end: interval.end });
      }
    }
    result = next;
  }
  return result;
};

const breakEnd = (item: AttendanceBreakView, nowIso: string): string => item.endedAt ?? nowIso;

/**
 * Builds horizontal 24h timeline segments for one shift on its work date.
 * Work segments after the standard shift threshold are marked as overtime,
 * and breaks are overlaid separately.
 */
export const buildShiftTimelineSegments = (
  shift: AttendanceShiftView,
  timeZone: string,
  now: Date = new Date(),
): AttendanceTimelineSegment[] => {
  const nowIso = now.toISOString();
  const start = minutesSinceWorkDate(shift.checkInAt, shift.workDate, timeZone);
  const end = shift.checkOutAt
    ? minutesSinceWorkDate(shift.checkOutAt, shift.workDate, timeZone)
    : minutesSinceWorkDate(nowIso, shift.workDate, timeZone);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return [];

  const breakIntervals = (shift.breaks ?? [])
    .map((item) => ({
      start: minutesSinceWorkDate(item.startedAt, shift.workDate, timeZone),
      end: minutesSinceWorkDate(breakEnd(item, nowIso), shift.workDate, timeZone),
    }))
    .filter((item) => Number.isFinite(item.start) && Number.isFinite(item.end) && item.end > item.start);

  const workIntervals = subtractIntervals([{ start, end }], breakIntervals);
  const standard = Math.max(1, shift.standardShiftMinutes || 480);
  let worked = 0;
  const segments: AttendanceTimelineSegment[] = [];

  for (const interval of workIntervals) {
    let cursor = interval.start;
    while (cursor < interval.end) {
      const remainingRegular = Math.max(0, standard - worked);
      const pieceEnd = Math.min(interval.end, cursor + remainingRegular);
      const kind: AttendanceTimelineSegment["kind"] = pieceEnd > cursor ? "work" : "overtime";
      const effectiveEnd = pieceEnd > cursor ? pieceEnd : interval.end;
      const clipped = clipInterval(cursor, effectiveEnd, 0, 1440);
      if (clipped) {
        segments.push({
          key: `${shift.id}-${kind}-${segments.length}`,
          kind,
          startMinute: clipped.start,
          endMinute: clipped.end,
        });
      }
      worked += effectiveEnd - cursor;
      cursor = effectiveEnd;
    }
  }

  breakIntervals.forEach((interval, index) => {
    const clipped = clipInterval(interval.start, interval.end, 0, 1440);
    if (clipped) {
      segments.push({
        key: `${shift.id}-break-${index}`,
        kind: "break",
        startMinute: clipped.start,
        endMinute: clipped.end,
      });
    }
  });

  return segments.sort((a, b) => a.startMinute - b.startMinute || a.endMinute - b.endMinute);
};

export const isActiveShiftStatus = (status: AttendanceShiftStatus): boolean =>
  status === "OPEN" || status === "ON_BREAK";

export const isNonVoidedShift = (shift: AttendanceShiftView): boolean =>
  shift.status !== "VOIDED";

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

export const adjustmentStatusTone = (
  status: AttendanceAdjustmentStatus,
): "success" | "processing" | "warning" | "error" | "neutral" => {
  switch (status) {
    case "APPROVED":
      return "success";
    case "REJECTED":
      return "error";
    case "PENDING":
    default:
      return "warning";
  }
};

export const shiftSourceLabelKey = (source: AttendanceShiftSource): string =>
  `driverAttendance.source.${source}`;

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

export const formatAttendanceMinutes = (value: number | null | undefined): string => {
  const total = Math.max(0, Math.round(Number(value) || 0));
  return `${Math.floor(total / 60)}h ${pad(total % 60)}m`;
};
