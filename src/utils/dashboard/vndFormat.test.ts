import { describe, expect, it } from "vitest";
import { formatVndAxis, formatVndShort } from "@/utils/dashboard/vndFormat";

describe("vndFormat", () => {
  it("formats amounts in billions and millions of dong", () => {
    expect(formatVndShort(6_001_600_000)).toBe("6.00 tỷ ₫");
    expect(formatVndShort(297_600_000)).toBe("298 tr ₫");
  });

  it("formats chart axis ticks", () => {
    expect(formatVndAxis(10_217_600_000)).toBe("10218 tr đ");
    expect(formatVndAxis(401_760_000)).toBe("402 tr đ");
  });
});
