import { describe, expect, it } from "vitest";

import type { LoadFinancialSummaryDto } from "@/types/profitability/profitability.dto";
import { laneProfitRows, loadProfitRow, lossReason, profitTotals, truckProfitRows } from "@/utils/profitability/profitRows";

const cost = (category: string, amount: number, behavior = "VARIABLE") => ({ amount, behavior, category, costId: `${category}-${amount}` });
const load = (id: string, revenue: number | null, costs: ReturnType<typeof cost>[], extra: object = {}) =>
  loadProfitRow({
    actualCost: costs.reduce((total, { amount }) => total + amount, 0),
    actualInvoicedRevenue: revenue,
    costClassification: { costs, unallocatedTripCosts: [] },
    currency: "VND",
    loadId: id,
    loadNumber: id,
    quotedRevenue: null,
    ...extra,
  } as unknown as LoadFinancialSummaryDto);

describe("dòng lãi lỗ", () => {
  it("chia chi phí theo khoản, phần còn lại vào Khác để các cột cộng đúng bằng tiền chi", () => {
    const row = load("1", 6_800_000, [cost("FUEL", 2_300_000), cost("TOLL", 600_000), cost("DRIVER", 1_100_000), cost("PERMIT", 200_000)]);
    expect(row.costs).toEqual({ driver: 1_100_000, fuel: 2_300_000, other: 200_000, toll: 600_000 });
    expect(row).toMatchObject({ gaps: [], margin: 38, profit: 2_600_000 });
  });

  it("chưa có hóa đơn hoặc chưa có chi phí thì không kết luận là lãi hay lỗ", () => {
    expect(load("1", null, [cost("FUEL", 100)])).toMatchObject({ gaps: ["invoice", "driver"], margin: null, profit: null });
    expect(load("2", 500, [])).toMatchObject({ gaps: ["cost"], margin: null, profit: null });
  });

  it("nói rõ khoản còn thiếu, khoản chưa phân loại và chi phí chuyến chưa chia", () => {
    const row = load("1", 1_000, [cost("TOLL", 100), cost("OTHER", 50, "UNCLASSIFIED")], {
      costClassification: { costs: [cost("TOLL", 100), cost("OTHER", 50, "UNCLASSIFIED")], unallocatedTripCosts: [cost("FUEL", 70)] },
    });
    expect(row.gaps).toEqual(["fuel", "driver", "unclassified", "tripCosts"]);
    expect(row.profit).toBe(850);
  });

  it("xe và tuyến xếp theo tiền thu, chỗ backend ghi chưa rõ thì để trống", () => {
    const trucks = truckProfitRows([
      { currency: "VND", loadCount: 1, totalCost: 0, totalRevenue: 10, truckNumber: "UNALLOCATED" },
      { currency: "VND", loadCount: 2, totalCost: 5, totalRevenue: 20, truckId: "t1", truckNumber: "51D-117.03" },
    ]);
    expect(trucks.map(({ name, truckId }) => [truckId, name])).toEqual([["t1", "51D-117.03"], [null, null]]);
    const [lane] = laneProfitRows([{ currency: "VND", destinationState: "UNKNOWN", originState: "BÌNH DƯƠNG", totalCost: 5, totalRevenue: 20 }]);
    expect(lane).toMatchObject({ from: "Bình Dương", to: null });
  });
});

describe("dòng cộng", () => {
  it("cộng thu, chi, lãi; tiền khác đồng thì đếm riêng, không cộng chung", () => {
    const totals = profitTotals([
      load("1", 1_000, [cost("FUEL", 300), cost("DRIVER", 200)]),
      load("2", 500, [cost("FUEL", 400), cost("DRIVER", 200)]),
      load("3", 90, [cost("FUEL", 10)], { currency: "USD" }),
    ]);
    expect(totals).toMatchObject({ cost: 1_100, foreign: 1, isProvisional: false, losing: 1, profit: 400, revenue: 1_500, rows: 2 });
  });

  it("chi phí chuyến nằm ở hai tuyến chỉ tính một lần", () => {
    const shared = { costClassification: { costs: [], unallocatedTripCosts: [cost("FUEL", 70)] } };
    expect(profitTotals([load("1", 10, [], shared), load("2", 10, [], shared)])).toMatchObject({ isProvisional: true, tripCosts: 70 });
  });
});

describe("vì sao lỗ", () => {
  const loss = load("lỗ", 2_100, [cost("FUEL", 1_320), cost("DRIVER", 650), cost("TOLL", 260)]);

  it("nêu khoản chi lớn nhất và so với các đơn khác", () => {
    const rows = [loss, load("1", 1_000, [cost("FUEL", 280)]), load("2", 1_000, [cost("FUEL", 340)]), load("3", 0, [cost("FUEL", 900)])];
    expect(lossReason(loss, rows)).toEqual({ kind: "fuel", others: { max: 34, min: 28 }, percent: 63 });
    expect(lossReason(loss, [loss])).toMatchObject({ others: null });
  });

  it("đơn có lãi hoặc chưa biết lãi thì không có lý do lỗ", () => {
    expect(lossReason(load("1", 1_000, [cost("FUEL", 280)]), [])).toBeNull();
    expect(lossReason(load("2", 0, [cost("FUEL", 280)]), [])).toBeNull();
  });
});
