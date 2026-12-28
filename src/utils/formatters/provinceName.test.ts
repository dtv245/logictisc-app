import { describe, expect, it } from "vitest";

import { provinceName } from "@/utils/formatters/provinceName";

describe("provinceName", () => {
  it.each([
    ["BÌNH DƯƠNG", "Bình Dương"],
    ["BÀ RỊA - VŨNG TÀU", "Bà Rịa - Vũng Tàu"],
    ["TP.HCM", "TP.HCM"],
    ["TP HỒ CHÍ MINH", "TP Hồ Chí Minh"],
    ["Cần Thơ", "Cần Thơ"],
    ["CA", "CA"],
  ])("%s thành %s", (value, expected) => expect(provinceName(value)).toBe(expected));

  it.each([undefined, null, "", "  ", "UNKNOWN"])("%s là chưa rõ", (value) => expect(provinceName(value)).toBeNull());
});
