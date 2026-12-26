import { describe, expect, it } from "vitest";

import { formatNotificationTime, isToday } from "@/utils/notifications/notificationTime";

// Giờ địa phương của máy chạy test, nên dựng bằng Date thay vì chuỗi có múi giờ.
const now = new Date(2026, 11, 24, 13, 10);
const at = (...parts: [number, number, number, number, number]) => new Date(...parts).toISOString();
const format = (value: string, locale = "vi-VN") => formatNotificationTime(value, now, locale);

describe("notification time", () => {
  it("counts minutes within the last hour", () => {
    expect(format(at(2026, 11, 24, 13, 6))).toBe("4 phút trước");
    expect(format(at(2026, 11, 24, 13, 6), "en-US")).toBe("4 minutes ago");
  });

  it("does not show the future when the server clock is ahead", () => {
    expect(format(at(2026, 11, 24, 13, 12), "en-US")).toBe("this minute");
    expect(isToday(at(2026, 11, 24, 13, 12), now)).toBe(true);
  });

  it("shows the hour today, then yesterday, then the date", () => {
    expect(format(at(2026, 11, 24, 8, 0))).toBe("08:00");
    expect(format(at(2026, 11, 23, 23, 50))).toBe("hôm qua 23:50");
    expect(format(at(2026, 11, 21, 8, 0))).toBe("21/12");
    expect(format(at(2025, 11, 21, 8, 0))).toContain("2025");
  });

  it("splits days by the calendar, not by 24 hours", () => {
    expect(isToday(at(2026, 11, 24, 0, 5), now)).toBe(true);
    expect(isToday(at(2026, 11, 23, 23, 55), now)).toBe(false);
  });

  it("shows nothing for a broken date", () => {
    expect(format("không phải ngày")).toBe("");
  });
});
