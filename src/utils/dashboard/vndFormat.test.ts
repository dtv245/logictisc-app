import { describe, expect, it } from "vitest";
import { formatVndAxis, formatVndShort } from "@/utils/dashboard/vndFormat";

describe("vndFormat", () => {
  it("formats amounts in billions and millions of dong", () => {
    expect(formatVndShort(6_001_600_000)).toBe("6.00 tỷ ₫");
    expect(formatVndShort(297_600_000)).toBe("298 tr ₫");
  });

  it("keeps the unit of a loss by its magnitude", () => {
    expect(formatVndShort(-1_500_000_000)).toBe("-1.50 tỷ ₫");
    expect(formatVndShort(-297_600_000)).toBe("-298 tr ₫");
  });

  it("shows amounts under one million in full instead of 0 tr ₫", () => {
    expect(formatVndShort(400_000)).toBe("400.000 ₫");
    expect(formatVndShort(-400_000)).toBe("-400.000 ₫");
    expect(formatVndShort(0)).toBe("0 ₫");
    expect(formatVndShort(-0.4)).toBe("0 ₫");
  });

  it("formats chart axis ticks", () => {
    expect(formatVndAxis(10_217_600_000)).toBe("10218 tr đ");
    expect(formatVndAxis(401_760_000)).toBe("402 tr đ");
  });
});
