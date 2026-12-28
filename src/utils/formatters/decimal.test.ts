import { describe, expect, it } from "vitest";
import { toWireDecimal } from "@/utils/formatters/decimal";

describe("toWireDecimal — TEST-09", () => {
  it.each([
    [12.5, 12.5],
    ["100.10", 100.1],
    ["0", 0],
    [-3.25, -3.25],
  ])("%s → %s", (input, expected) => {
    expect(toWireDecimal(input)).toBe(expected);
  });

  it("từ chối số mất chính xác khi đổi sang number", () => {
    expect(() => toWireDecimal("12345678901234567890.123")).toThrow("DECIMAL_PRECISION_UNSUPPORTED");
  });
});
