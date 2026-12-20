import { describe, expect, it } from "vitest";

import {
  VOLUME_TOLERANCE_M3,
  WEIGHT_TOLERANCE_KG,
  checkMeasure,
  toLoadItemFormRows,
  toLoadItemRequests,
} from "@/utils/loads/loadItemsPayload";

describe("loadItemsPayload", () => {
  it("drops rows without a description and converts kg/m³ to lbs/ft³", () => {
    const requests = toLoadItemRequests([
      { description: "  Gạo ST25  ", sku: " SKU-1 ", quantity: 10, unit: "BAG", weightKg: 500, volumeM3: 1 },
      { description: "   ", quantity: 1, unit: "PALLET" },
      { description: "Thùng carton", quantity: 2, unit: "CARTON", weightKg: 0, volumeM3: null },
    ]);
    expect(requests).toHaveLength(2);
    expect(requests[0]).toMatchObject({ description: "Gạo ST25", sku: "SKU-1", quantity: 10, unit: "BAG" });
    expect(requests[0].weightLbs).toBeCloseTo(1102.31, 1);
    expect(requests[0].volumeCuft).toBeCloseTo(35.31, 2);
    expect(requests[1]).toMatchObject({ sku: null, weightLbs: null, volumeCuft: null });
  });

  it("round-trips API rows back to form rows in kg/m³", () => {
    const [row] = toLoadItemFormRows([
      { id: "i1", lineNo: 1, description: "Gạo", sku: null, quantity: 3, unit: "BAG", weightLbs: 220.462, volumeCuft: null },
    ]);
    expect(row).toMatchObject({ description: "Gạo", quantity: 3, unit: "BAG", volumeM3: null });
    expect(row).not.toHaveProperty("sku");
    expect(row.weightKg).toBeCloseTo(100, 2);
  });

  it("mirrors the backend rule: all lines measured → must equal the load; some measured → must not exceed it", () => {
    expect(checkMeasure([400, 600], 1000, WEIGHT_TOLERANCE_KG)).toEqual({ total: 1000, complete: true, matches: true });
    expect(checkMeasure([400, 500], 1000, WEIGHT_TOLERANCE_KG).matches).toBe(false);
    expect(checkMeasure([400, null], 1000, WEIGHT_TOLERANCE_KG)).toEqual({ total: 400, complete: false, matches: true });
    expect(checkMeasure([1200, null], 1000, WEIGHT_TOLERANCE_KG).matches).toBe(false);
    expect(checkMeasure([5, 5], null, VOLUME_TOLERANCE_M3).matches).toBe(true);
    expect(checkMeasure([null, undefined], 10, VOLUME_TOLERANCE_M3)).toEqual({ total: null, complete: false, matches: true });
  });
});
