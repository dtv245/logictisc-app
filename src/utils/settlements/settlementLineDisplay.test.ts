import i18next from "i18next";
import { beforeEach, describe, expect, it } from "vitest";

import { setTestLocale } from "@/tests/testLocale";
import type { SettlementLineView } from "@/types/settlements/settlement.dto";
import { settlementLineDisplay } from "@/utils/settlements/settlementLineDisplay";

const line = (changes: Partial<SettlementLineView>): SettlementLineView => ({
  id: "line-1",
  lineType: "MILEAGE",
  lineClass: "EARNING",
  description: "Mileage pay",
  quantity: "62.137119",
  unit: "MILE",
  rate: "4828.032",
  amount: "300000",
  currency: "VND",
  ...changes,
});

const show = (changes: Partial<SettlementLineView>) => {
  const { quantity, rate } = settlementLineDisplay(line(changes), i18next.t.bind(i18next), "vi-VN");
  return [quantity, rate].map((value) => value.replace(/\u00a0/g, " "));
};

describe("settlementLineDisplay", () => {
  beforeEach(() => setTestLocale("vi"));

  it("đổi dòng lương quãng đường sang km", () => {
    expect(show({})).toEqual(["100 km", "3.000 VND/km"]);
  });

  it("dòng theo doanh thu hiện số tiền và tỷ lệ", () => {
    expect(show({ lineType: "REVENUE_PERCENT", quantity: "12000000", unit: "VND", rate: "0.25" }))
      .toEqual(["12.000.000 VND", "25%"]);
  });

  it("giữ đơn vị của các dòng khác, đơn vị lạ thì hiện nguyên mã", () => {
    expect(show({ lineType: "LOAD", quantity: 1, unit: "LOAD", rate: 500000 })).toEqual(["1 đơn", "500.000 VND/đơn"]);
    expect(show({ lineType: "X", quantity: 2, unit: "PALLET", rate: 1000 })).toEqual(["2 PALLET", "1.000 VND/PALLET"]);
  });

  it("thiếu số thì để dấu gạch, không coi là 0", () => {
    const missing = null as unknown as string;
    expect(show({ quantity: missing, rate: missing })).toEqual(["—", "—"]);
  });
});
