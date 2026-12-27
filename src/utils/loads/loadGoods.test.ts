import { describe, expect, it } from "vitest";

import { goodsTotals, isBlankGoodsRow, toItemRows } from "@/utils/loads/loadGoods";

const drinks = { description: "Nước giải khát", unit: "PALLET" as const, quantity: 4, kgEach: 800, m3Each: 1.8 };

describe("loadGoods", () => {
  it("nhân số đo một kiện với số kiện để ra số đo của dòng", () => {
    expect(toItemRows([drinks])).toEqual([
      { description: "Nước giải khát", unit: "PALLET", quantity: 4, weightKg: 3200, volumeM3: 7.2 },
    ]);
  });

  it("bỏ dòng trống nhưng giữ dòng chỉ có số kg, để form còn báo thiếu mô tả", () => {
    expect(isBlankGoodsRow({ quantity: 1, unit: "PALLET" })).toBe(true);
    expect(isBlankGoodsRow({ quantity: 1, unit: "PALLET", kgEach: 5 })).toBe(false);
    expect(toItemRows([{ quantity: 1, unit: "PALLET" }])).toEqual([]);
    expect(goodsTotals(undefined)).toEqual({ packages: 0, weightKg: null, volumeM3: null, withoutWeight: [] });
  });

  it("còn dòng chưa có kg thì không đưa ra tổng thiếu, và nêu tên dòng đó", () => {
    const cabinets = { description: "Tủ trưng bày", unit: "CRATE" as const, quantity: 2, m3Each: 1.368 };
    expect(goodsTotals([drinks, cabinets])).toEqual({
      packages: 6, weightKg: null, volumeM3: 9.936, withoutWeight: ["Tủ trưng bày"],
    });
    expect(goodsTotals([drinks, { ...cabinets, kgEach: 120.5 }])).toMatchObject({ weightKg: 3441, withoutWeight: [] });
  });
});
