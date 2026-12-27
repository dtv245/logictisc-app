import { describe, expect, it } from "vitest";

import {
  ATTENDANCE_TIME_ZONE,
  resolvePresetRange,
} from "@/utils/drivers/attendance";

describe("attendance utils", () => {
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
});
