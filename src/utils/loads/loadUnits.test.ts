import { describe, expect, it } from "vitest";
import {
  cubicFeetToCubicMeters,
  cubicMetersToCubicFeet,
  fromLoadApiUnits,
  kgToLbs,
  kmToMiles,
  lbsToKg,
  milesToKm,
  toLoadApiUnits,
} from "@/utils/loads/loadUnits";

describe("loadUnits", () => {
  it("converts each unit both ways", () => {
    expect(kmToMiles(160.9344)).toBe(100);
    expect(milesToKm(100)).toBe(160.9);
    expect(kgToLbs(1000)).toBe(2204.62);
    expect(lbsToKg(2204.62)).toBe(1000);
    expect(cubicMetersToCubicFeet(1)).toBe(35.31);
    expect(cubicFeetToCubicMeters(35.31)).toBe(1);
  });

  it("round-trips form values through the API units without drift", () => {
    const form = { distanceKm: 1720.5, weightKg: 12500, volumeM3: 33.2, name: "Lô A" };
    const api = toLoadApiUnits(form);
    expect(api).toEqual({ name: "Lô A", distance: 1069.069, weightLbs: 27557.78, volumeCuft: 1172.45 });
    const back = fromLoadApiUnits(api)!;
    expect(back.distanceKm).toBeCloseTo(1720.5, 1);
    expect(back.weightKg).toBeCloseTo(12500, 1);
    expect(back.volumeM3).toBeCloseTo(33.2, 2);
  });

  it("never sends form-only fields and drops cleared optional measures", () => {
    const api = toLoadApiUnits({ distanceKm: 10, weightKg: undefined, volumeM3: "", weightLbs: 5, volumeCuft: 7 });
    expect(api).not.toHaveProperty("distanceKm");
    expect(api).not.toHaveProperty("weightKg");
    expect(api).not.toHaveProperty("volumeM3");
    expect(api).not.toHaveProperty("weightLbs");
    expect(api).not.toHaveProperty("volumeCuft");
  });

  it("leaves API fields alone when the form has no metric field", () => {
    expect(toLoadApiUnits({ distance: 12 })).toEqual({ distance: 12 });
  });

  it("ignores zero, negative and non-numeric backend values", () => {
    expect(fromLoadApiUnits({ distance: 0, weightLbs: -1, volumeCuft: "x" })).toEqual({
      distance: 0,
      weightLbs: -1,
      volumeCuft: "x",
    });
    expect(fromLoadApiUnits(undefined)).toBeUndefined();
  });

  it("gửi lại đúng số đã lưu khi người dùng không đổi ô, và null khi xóa trống", () => {
    const record = { distance: 1069.0712, weightLbs: 27557.123, volumeCuft: 1172.4567 };
    const shown = fromLoadApiUnits(record)!;
    const measures = { distanceKm: shown.distanceKm, weightKg: shown.weightKg, volumeM3: shown.volumeM3 };

    expect(toLoadApiUnits(measures, record)).toEqual(record);
    expect(toLoadApiUnits({ ...measures, weightKg: 1000, volumeM3: null }, record)).toEqual({
      distance: 1069.0712,
      weightLbs: 2204.62,
      volumeCuft: null,
    });
  });
});
