import { describe, expect, it } from "vitest";

import { perKmToPerMile, perMileToPerKm } from "@/utils/formatters/payRateUnits";

describe("payRateUnits", () => {
  it("3.000 đ/km là 4.828,032 đ/dặm", () => {
    expect(perKmToPerMile(3000)).toBe(4828.032);
    expect(perMileToPerKm(4828.032)).toBe(3000);
  });

  it.each([0, 0.4, 0.4039, 1250.5, 3000, 12345.678901])("nhập %d đ/km rồi mở lại vẫn thấy đúng số đó", (rate) => {
    expect(perMileToPerKm(perKmToPerMile(rate))).toBe(rate);
  });

  it("làm tròn theo số lẻ backend lưu được", () => {
    expect(perKmToPerMile(3000, 2)).toBe(4828.03);
    expect(perMileToPerKm(4828.03, 0)).toBe(3000);
  });
});
