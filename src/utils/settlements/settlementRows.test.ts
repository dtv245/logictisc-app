import { describe, expect, it } from "vitest";

import { settlement } from "@/tests/fixtures/settlement";
import type { SettlementLineView } from "@/types/settlements/settlement.dto";
import { isSettlementOpen, kmGap, settlementStep, sharedMileRate, splitSettlementLines, sumAmounts } from "@/utils/settlements/settlementRows";

const line = (id: string, values: Partial<SettlementLineView>): SettlementLineView => ({
  amount: 0, currency: "VND", description: "", id, lineClass: "EARNING", lineType: "MILEAGE", quantity: 1, rate: 1, unit: "MILE", ...values,
});

describe("splitSettlementLines", () => {
  const lines = [
    line("a", { amount: 1_069_600, loadId: "load-1", quantity: 237.4, rate: 4506, sourceId: "assignment-1", tripId: "trip-1" }),
    line("b", { amount: 200_000, lineType: "ACCESSORIAL", loadId: "load-1", tripId: "trip-1" }),
    line("c", { amount: 599_200, quantity: 133, rate: 4506, sourceId: "assignment-2", tripId: "trip-2" }),
    line("d", { amount: 150_000, lineType: "ACCESSORIAL", loadId: "load-9" }),
    line("e", { amount: 1_000_000, lineClass: "DEDUCTION", lineType: "DEDUCTION", tripId: "trip-1" }),
  ];

  it("gom tiền công và phụ phí theo chuyến, khoản trừ và khoản không gắn chuyến nằm riêng", () => {
    const { others, trips } = splitSettlementLines({ ...settlement, lines });
    expect(trips).toEqual([
      expect.objectContaining({ assignmentId: "assignment-1", extraPay: 200_000, loadIds: ["load-1"], paidMiles: 237.4, pay: 1_069_600, total: 1_269_600, tripId: "trip-1" }),
      expect.objectContaining({ assignmentId: "assignment-2", extraPay: 0, loadIds: [], pay: 599_200, total: 599_200, tripId: "trip-2" }),
    ]);
    expect(others.map(({ id }) => id)).toEqual(["d", "e"]);
    expect(sharedMileRate(trips)).toBe(4506);
  });

  it("trả theo đơn thì một chuyến có nhiều dòng công và không có số km", () => {
    const { trips } = splitSettlementLines({
      ...settlement,
      lines: ["load-1", "load-2"].map((loadId) => line(loadId, { amount: 350_000, lineType: "LOAD", loadId, tripId: "trip-1", unit: "LOAD" })),
    });
    expect(trips).toEqual([expect.objectContaining({ loadIds: ["load-1", "load-2"], paidMiles: null, pay: 700_000 })]);
    expect(sharedMileRate(trips)).toBeNull();
  });

  it("bản điều chỉnh không gom theo chuyến", () => {
    const { others, trips } = splitSettlementLines({ ...settlement, lines, settlementType: "ADJUSTMENT" });
    expect(trips).toEqual([]);
    expect(others).toHaveLength(lines.length);
  });
});

it("cộng tiền không để lại phần lẻ của số thực", () => {
  expect(sumAmounts(["0.1", 0.2])).toBe(0.3);
});

describe("kmGap", () => {
  it("báo từ 10% trở lên, cả khi chạy nhiều hơn lẫn ít hơn", () => {
    expect(kmGap(100, 110)?.share).toBeCloseTo(0.1);
    expect(kmGap(100, 90)?.share).toBeCloseTo(-0.1);
    expect(kmGap(100, 109.9)).toBeNull();
  });

  it("thiếu số km thì không kết luận", () => {
    expect(kmGap(null, 120)).toBeNull();
    expect(kmGap(0, 120)).toBeNull();
    expect(kmGap(100, undefined)).toBeNull();
  });
});

it("xếp trạng thái vào bốn bước", () => {
  expect((["CALCULATED", "VALIDATION_REQUIRED", "IN_REVIEW", "APPROVED", "LOCKED", "PAID", "REVERSED"] as const).map(settlementStep))
    .toEqual([1, 1, 2, 3, 4, 4, undefined]);
  expect(isSettlementOpen("APPROVED")).toBe(true);
  expect(isSettlementOpen("LOCKED")).toBe(false);
  expect(isSettlementOpen("CANCELLED")).toBe(false);
});
