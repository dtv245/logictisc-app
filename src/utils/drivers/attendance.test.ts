import { describe, expect, it } from "vitest";

import type { AttendanceShiftView } from "@/types/drivers/driver-attendance.types";
import {
  ATTENDANCE_TIME_ZONE,
  buildShiftTimelineSegments,
  formatDurationMinutes,
  resolvePresetRange,
} from "@/utils/drivers/attendance";

const shiftFixture = (): AttendanceShiftView => ({
  id: "shift-1",
  driverId: "driver-1",
  workDate: "2026-12-16",
  status: "COMPLETED",
  source: "DRIVER_SELF",
  checkInAt: "2026-12-16T01:00:00Z",
  checkInLatitude: null,
  checkInLongitude: null,
  checkInLocation: null,
  checkInNote: null,
  checkOutAt: "2026-12-16T10:30:00Z",
  checkOutLatitude: null,
  checkOutLongitude: null,
  checkOutLocation: null,
  checkOutNote: null,
  truckId: null,
  truckNumber: null,
  tripId: null,
  grossMinutes: 570,
  breakMinutes: 60,
  netWorkMinutes: 510,
  regularMinutes: 480,
  overtimeMinutes: 30,
  standardShiftMinutes: 480,
  elapsedMinutes: null,
  isAdjusted: false,
  version: 1,
  breaks: [
    {
      id: "break-1",
      breakType: "MEAL",
      startedAt: "2026-12-16T05:00:00Z",
      endedAt: "2026-12-16T06:00:00Z",
      durationMinutes: 60,
      latitude: null,
      longitude: null,
      note: null,
      open: false,
    },
  ],
  adjustments: [],
});

describe("attendance utils", () => {
  it("formats duration in Vietnamese and English", () => {
    expect(formatDurationMinutes(510, "vi")).toBe("8 giờ 30 phút");
    expect(formatDurationMinutes(510, "en")).toBe("8h 30m");
    expect(formatDurationMinutes(45, "vi")).toBe("45 phút");
    expect(formatDurationMinutes(480, "en")).toBe("8h");
  });

  it("resolves preset date ranges in the attendance timezone", () => {
    const now = new Date("2026-12-16T18:30:00Z"); // 2026-12-17 01:30 in HCM
    expect(resolvePresetRange("today", ATTENDANCE_TIME_ZONE, now)).toEqual({
      from: "2026-12-17",
      to: "2026-12-17",
    });
    expect(resolvePresetRange("last7Days", ATTENDANCE_TIME_ZONE, now)).toEqual({
      from: "2026-12-11",
      to: "2026-12-17",
    });
    expect(resolvePresetRange("thisWeek", ATTENDANCE_TIME_ZONE, now)).toEqual({
      from: "2026-12-14",
      to: "2026-12-20",
    });
    expect(resolvePresetRange("thisMonth", ATTENDANCE_TIME_ZONE, now)).toEqual({
      from: "2026-12-01",
      to: "2026-12-31",
    });
  });

  it("builds 24h timeline segments with breaks and overtime split", () => {
    const segments = buildShiftTimelineSegments(
      shiftFixture(),
      ATTENDANCE_TIME_ZONE,
      new Date("2026-12-16T12:00:00Z"),
    );
    expect(segments.map((segment) => ({
      kind: segment.kind,
      start: Math.round(segment.startMinute),
      end: Math.round(segment.endMinute),
    }))).toEqual([
      { kind: "work", start: 480, end: 720 },
      { kind: "break", start: 720, end: 780 },
      { kind: "work", start: 780, end: 1020 },
      { kind: "overtime", start: 1020, end: 1050 },
    ]);
  });

  it("clips segments that cross midnight to the work date window", () => {
    const shift = shiftFixture();
    shift.checkInAt = "2026-12-16T14:00:00Z"; // 21:00 in HCM
    shift.checkOutAt = "2026-12-16T18:00:00Z"; // 01:00 next day in HCM
    shift.breaks = [];
    shift.standardShiftMinutes = 480;
    const segments = buildShiftTimelineSegments(
      shift,
      ATTENDANCE_TIME_ZONE,
      new Date("2026-12-17T03:00:00Z"),
    );
    expect(segments.map((segment) => ({
      kind: segment.kind,
      start: Math.round(segment.startMinute),
      end: Math.round(segment.endMinute),
    }))).toEqual([
      { kind: "work", start: 1260, end: 1440 },
    ]);
  });
});
