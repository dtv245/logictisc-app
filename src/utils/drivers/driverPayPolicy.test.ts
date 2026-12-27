import Decimal from "decimal.js";
import i18next from "i18next";
import { beforeEach, describe, expect, it } from "vitest";

import { MILEAGE_BASES, PAY_METHODS, REVENUE_BASES } from "@/constants/driverPayPolicy";
import { setTestLocale } from "@/tests/testLocale";
import type { DriverPayPolicyFormValues, DriverPayPolicyView } from "@/types/drivers/driverPayPolicy.dto";
import {
  formatPayRate,
  formatPercentDisplay,
  formatRate,
  payPolicyInEffect,
  percentToRatio,
  ratioToPercent,
  toPayPolicyFormValues,
  toPayPolicyRequest,
} from "@/utils/drivers/driverPayPolicy";
import { tripKmToMiles } from "@/utils/trips/tripDisplay";

const policy: DriverPayPolicyView = {
  id: "pol-1",
  policyCode: "LUONG-KM",
  name: "Lương theo km",
  driverId: null,
  payMethod: "PER_MILE",
  perMileRate: 4828.032,
  perLoadRate: null,
  hourlyRate: null,
  dailyRate: null,
  flatRate: null,
  revenuePercentage: null,
  mileageBasis: "PLANNED_ALL_MILES",
  revenueBasis: null,
  detentionRate: null,
  detentionFreeMinutes: null,
  detentionBlockMinutes: null,
  layoverRate: null,
  stopPayRate: null,
  currency: "VND",
  effectiveFrom: "2026-01-01",
  effectiveTo: null,
  policyVersion: 1,
  active: true,
};

const formValues: DriverPayPolicyFormValues = {
  policyCode: " LUONG-KM ",
  name: " Lương theo km ",
  isDefaultScope: true,
  payMethod: "PER_MILE",
  perKmRate: 3000,
  mileageBasis: "PLANNED_ALL_MILES",
  currency: "VND",
  effectiveFrom: "2026-05-01",
};

/** Chuỗi tiền dùng dấu cách không ngắt giữa số và mã tiền. */
const text = (value: string) => value.replace(/\u00a0/g, " ");

describe("driverPayPolicy", () => {
  it("chạy 100 km với 3.000 đ/km thì trả 300.000 đ", () => {
    const { perMileRate } = toPayPolicyRequest(formValues);

    // Backend nhân số dặm của phân công với đơn giá theo dặm rồi làm tròn về đồng.
    const pay = new Decimal(tripKmToMiles(100)).times(perMileRate!).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);

    expect(perMileRate).toBe(4828.032);
    expect(pay.toNumber()).toBe(300_000);
  });

  describe("phần trăm", () => {
    it("converts 25% UI input to 0.25 transport ratio", () => {
      expect(percentToRatio(25)).toBe(0.25);
      expect(percentToRatio(100)).toBe(1.0);
      expect(percentToRatio(0)).toBe(0.0);
      expect(percentToRatio(33.3333)).toBe(0.333333);
      expect(percentToRatio(null)).toBeNull();
      expect(percentToRatio(undefined)).toBeNull();
    });

    it("converts 0.25 transport ratio to 25 UI percentage", () => {
      expect(ratioToPercent(0.25)).toBe(25);
      expect(ratioToPercent(1.0)).toBe(100);
      expect(ratioToPercent(0.0)).toBe(0);
      expect(ratioToPercent(null)).toBeNull();
      expect(ratioToPercent(undefined)).toBeNull();
    });

    it("viết phần trăm theo ngôn ngữ", () => {
      expect(formatPercentDisplay(0.25)).toBe("25%");
      expect(formatPercentDisplay(0.275)).toBe("27.5%");
      expect(formatPercentDisplay(0.275, "vi-VN")).toBe("27,5%");
      expect(formatPercentDisplay(null)).toBe("—");
    });
  });

  describe("danh mục giá trị backend nhận", () => {
    it("defines exactly the backend supported pay methods", () => {
      expect(PAY_METHODS).toEqual(["PER_MILE", "PER_LOAD", "PERCENT_REVENUE", "HOURLY", "DAILY", "FLAT_RATE"]);
    });

    it("defines the supported mileage and revenue bases", () => {
      expect(MILEAGE_BASES).toEqual(["ACTUAL_ALL_MILES", "PLANNED_ALL_MILES"]);
      expect(REVENUE_BASES).toEqual(["PRIMARY_INVOICE_REVENUE", "NET_ELIGIBLE_REVENUE", "INVOICE_SUBTOTAL"]);
    });
  });

  describe("form và backend", () => {
    it("gửi đơn giá theo dặm, bỏ khoảng trắng thừa và cơ sở tính không dùng tới", () => {
      expect(toPayPolicyRequest({ ...formValues, revenueBasis: "INVOICE_SUBTOTAL" })).toMatchObject({
        policyCode: "LUONG-KM",
        name: "Lương theo km",
        driverId: null,
        perMileRate: 4828.032,
        mileageBasis: "PLANNED_ALL_MILES",
        revenueBasis: null,
        revenuePercentage: null,
        effectiveFrom: "2026-05-01",
        effectiveTo: null,
      });
    });

    it("không gửi đơn giá quãng đường khi đã đổi sang cách tính khác", () => {
      expect(toPayPolicyRequest({ ...formValues, payMethod: "PER_LOAD", perLoadRate: 500_000 })).toMatchObject({
        perMileRate: null,
        perLoadRate: 500_000,
        mileageBasis: null,
      });
    });

    it("nạp phiên bản cũ theo km và để trống ngày hiệu lực", () => {
      const values = toPayPolicyFormValues(policy);
      expect(values).toMatchObject({ perKmRate: 3000, isDefaultScope: true });
      expect(values.effectiveFrom).toBeUndefined();
    });

    it("chưa đổi đơn giá thì gửi lại đúng số đang lưu", () => {
      // 4.828 đ/dặm là 2.999,98 đ/km; quy đổi ngược sẽ lệch thành 4.827,999812.
      const previous = { ...policy, perMileRate: 4828 };
      const values = { ...toPayPolicyFormValues(previous), effectiveFrom: "2026-05-01" };

      expect(values.perKmRate).toBe(2999.98);
      expect(toPayPolicyRequest(values, previous).perMileRate).toBe(4828);
      expect(toPayPolicyRequest({ ...values, perKmRate: 3100 }, previous).perMileRate).toBe(4988.9664);
    });
  });

  describe("mức trả hiển thị", () => {
    beforeEach(() => setTestLocale("vi"));
    const show = (changes: Partial<DriverPayPolicyView>) =>
      text(formatPayRate({ ...policy, ...changes }, i18next.t.bind(i18next), "vi-VN"));

    it("viết theo km, không còn theo dặm", () => {
      expect(show({})).toBe("3.000 VND/km · Km kế hoạch");
      expect(show({ perMileRate: 0.65, currency: "USD", mileageBasis: "ACTUAL_ALL_MILES" }))
        .toBe("0,4039 USD/km · Km thực tế");
    });

    it.each([
      [{ payMethod: "PER_LOAD", perLoadRate: 500_000 }, "500.000 VND/đơn"],
      [{ payMethod: "HOURLY", hourlyRate: 45_000 }, "45.000 VND/giờ"],
      [{ payMethod: "DAILY", dailyRate: 400_000 }, "400.000 VND/ngày"],
      [{ payMethod: "FLAT_RATE", flatRate: 9_000_000 }, "9.000.000 VND/kỳ"],
      [{ payMethod: "PERCENT_REVENUE", revenuePercentage: 0.25, revenueBasis: "PRIMARY_INVOICE_REVENUE" }, "25% · Hóa đơn chính"],
    ] as const)("viết đúng đơn vị của từng cách tính: %j", (changes, expected) => {
      expect(show(changes)).toBe(expected);
    });

    it("chưa có số thì để dấu gạch", () => {
      expect(formatRate(null, { currency: "VND", locale: "vi-VN", unit: "giờ" })).toBe("—");
    });
  });
});

describe("payPolicyInEffect", () => {
  const own = { ...policy, driverId: "driver-1", id: "rieng" };
  const old = { ...own, effectiveTo: "2026-06-30", id: "cu" };

  it("chính sách riêng còn hiệu lực được ưu tiên, không có thì dùng chính sách chung", () => {
    expect(payPolicyInEffect([policy, old, own], "driver-1", "2026-12-27")?.id).toBe("rieng");
    expect(payPolicyInEffect([policy, old], "driver-1", "2026-12-27")?.id).toBe("pol-1");
    expect(payPolicyInEffect([own], "driver-2", "2026-12-27")).toBeUndefined();
    expect(payPolicyInEffect([{ ...policy, active: false }], "driver-1", "2026-12-27")).toBeUndefined();
  });
});
