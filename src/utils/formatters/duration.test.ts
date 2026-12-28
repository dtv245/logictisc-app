import { describe, expect, it } from "vitest";
import { formatDurationMinutes } from "@/utils/formatters/duration";

describe("formatDurationMinutes", () => {
  it("formats Vietnamese durations by default", () => {
    expect(formatDurationMinutes(45)).toBe("45 phút");
    expect(formatDurationMinutes(120)).toBe("2 giờ");
    expect(formatDurationMinutes(135)).toBe("2 giờ 15 phút");
    expect(formatDurationMinutes(510, "vi")).toBe("8 giờ 30 phút");
  });

  it("formats English durations", () => {
    expect(formatDurationMinutes(510, "en")).toBe("8h 30m");
    expect(formatDurationMinutes(480, "en")).toBe("8h");
    expect(formatDurationMinutes(30, "en-US")).toBe("30m");
  });

  it("formats Japanese durations", () => {
    expect(formatDurationMinutes(510, "ja")).toBe("8時間30分");
    expect(formatDurationMinutes(480, "ja")).toBe("8時間");
    expect(formatDurationMinutes(30, "ja")).toBe("30分");
  });

  it("shows a dash for missing values and clamps negatives", () => {
    expect(formatDurationMinutes(null)).toBe("—");
    expect(formatDurationMinutes(undefined)).toBe("—");
    expect(formatDurationMinutes(Number.NaN)).toBe("—");
    expect(formatDurationMinutes(-5)).toBe("0 phút");
  });
});
