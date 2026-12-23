import { describe, expect, it } from "vitest";

import { formatDriverSalary, fromDriverApi, toDriverApi } from "@/utils/drivers/driverSalary";

const perKm = { salaryAmount: 3000, salaryCurrency: "VND", salaryType: "PER_MILE" };

describe("driverSalary", () => {
  it("nhập 3.000 đ/km thì gửi 4.828,03 đ/dặm và mở lại vẫn là 3.000", () => {
    const sent = toDriverApi(perKm);
    expect(sent.salaryAmount).toBe(4828.03);
    expect(fromDriverApi(sent).salaryAmount).toBe(3000);
    expect(formatDriverSalary(sent)).toBe("3.000 VND/km");
  });

  it("chưa đổi mức lương thì gửi lại đúng số đang lưu", () => {
    const record = { salaryAmount: 0.65, salaryCurrency: "USD", salaryType: "PER_MILE" };
    expect(fromDriverApi(record).salaryAmount).toBe(0.4);
    expect(toDriverApi(fromDriverApi(record), record).salaryAmount).toBe(0.65);
    expect(toDriverApi({ ...fromDriverApi(record), salaryAmount: 0.5 }, record).salaryAmount).toBe(0.8);
  });

  it.each([
    ["MONTHLY", "15.000.000 VND/tháng"],
    ["HOURLY", "15.000.000 VND/giờ"],
    ["PER_TRIP", "15.000.000 VND/chuyến"],
  ])("lương %s không quy đổi", (salaryType, text) => {
    const values = { salaryAmount: 15_000_000, salaryCurrency: "VND", salaryType };
    expect(toDriverApi(values)).toEqual(values);
    expect(fromDriverApi(values)).toEqual(values);
    expect(formatDriverSalary(values)).toBe(text);
  });

  it("chưa có mức lương thì không bịa ra số", () => {
    expect(formatDriverSalary({ salaryAmount: null, salaryType: "PER_MILE" })).toBeNull();
    expect(fromDriverApi({ salaryType: "PER_MILE" })).toEqual({ salaryType: "PER_MILE" });
  });
});
