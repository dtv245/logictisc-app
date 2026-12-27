import { describe, expect, it } from "vitest";

import { isOpenAt, terminalHours } from "@/utils/terminals/terminalDisplay";

describe("giờ mở cửa kho bãi", () => {
  it("bỏ phần giây; thiếu một đầu thì chưa có giờ", () => {
    expect(terminalHours({ workingHoursClose: "22:00:00", workingHoursOpen: "06:00:00" })).toEqual({ close: "22:00", open: "06:00" });
    expect(terminalHours({ workingHoursClose: null, workingHoursOpen: "06:00:00" })).toBeNull();
  });

  it("tính cả kho mở qua nửa đêm và kho mở cả ngày", () => {
    const day = { close: "18:00", open: "07:00" };
    expect(["07:00", "12:30", "18:00"].every((time) => isOpenAt(day, time))).toBe(true);
    expect(["06:59", "18:01"].some((time) => isOpenAt(day, time))).toBe(false);
    const night = { close: "04:00", open: "20:00" };
    expect(["20:00", "23:59", "03:00"].every((time) => isOpenAt(night, time))).toBe(true);
    expect(isOpenAt(night, "12:00")).toBe(false);
    expect(isOpenAt({ close: "00:00", open: "00:00" }, "13:00")).toBe(true);
  });
});
