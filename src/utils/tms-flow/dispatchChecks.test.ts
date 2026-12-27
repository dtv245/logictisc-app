import { describe, expect, it } from "vitest";

import type { DriverProfileSummaryView } from "@/types/drivers/driver-profile.types";
import type { Load } from "@/types/loads/load.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { dispatchChecks, isTruckBlocked, isWrittenByAi, suggestionEta } from "@/utils/tms-flow/dispatchChecks";

const load = { id: "l1", number: 1024, isHazmat: false, weightLbs: 8818.49 } as Load;
const truck = { id: "t1", status: "available", vehicleCapacity: 8000, isHazmatPlacarded: false } as TruckResponse;
const suggestion = { decisionId: "d1", loadId: "l1", truckId: "t1", driverName: "An", reasoning: "Gần", metrics: { hosRemainingHours: 8.4 } } as TmsAiSuggestion;
const valid = { hasActiveRecord: true, expiryStatus: "VALID" };
const driver = (extra: object = {}) => ({ license: valid, healthCheck: valid, upcomingExpirations: [], ...extra }) as unknown as DriverProfileSummaryView;

const stateOf = (name: string, input: Partial<Parameters<typeof dispatchChecks>[0]> = {}) =>
  dispatchChecks({ driver: driver(), load, suggestion, truck, ...input }).find((check) => check.name === name);

describe("dispatchChecks", () => {
  it("passes everything the app can see and leaves the overlap check to the backend", () => {
    const states = dispatchChecks({ driver: driver(), load, suggestion, truck }).map(({ name, state }) => `${name}:${state}`);
    expect(states).toEqual([
      "driver:pass", "license:pass", "health:pass", "hazmat:pass", "truck:pass", "position:pass", "driving:pass", "deadline:pass", "capacity:pass", "overlap:later",
    ]);
  });

  it("omits what it could not read instead of calling it passed", () => {
    const names = dispatchChecks({ load, suggestion }).map(({ name }) => name);
    expect(names).toEqual(["driver", "position", "driving", "deadline", "overlap"]);
  });

  it("warns about driver papers that are missing, expired or about to expire", () => {
    const paper = (extra: object) => ({ driver: driver({ license: { ...valid, ...extra } }) });
    expect(stateOf("license", paper({ hasActiveRecord: false }))).toMatchObject({ state: "warning", detail: "noRecord" });
    expect(stateOf("license", paper({ expiryStatus: "EXPIRED" }))).toMatchObject({ state: "warning", detail: "expired" });
    expect(stateOf("license", paper({ expiryStatus: "EXPIRING_SOON" }))).toMatchObject({ state: "warning", detail: "expiring" });
    expect(stateOf("license", {
      driver: driver({ license: { ...valid, expiryStatus: "EXPIRING_SOON" }, upcomingExpirations: [{ type: "LICENSE", expiryDate: "2027-01-12" }] }),
    })).toMatchObject({ detail: "expiringOn", values: { date: "2027-01-12" } });
  });

  it("compares cargo in pounds with a truck capacity in kilograms", () => {
    expect(stateOf("capacity")?.values?.weight).toBeCloseTo(4000, 0);
    expect(stateOf("capacity", { truck: { ...truck, vehicleCapacity: 3500 } })).toMatchObject({ state: "blocked", detail: "capacityOver" });
    expect(stateOf("capacity", { truck: { ...truck, vehicleCapacity: 0 } })).toMatchObject({ state: "warning", detail: "capacityUnknown" });
    expect(stateOf("capacity", { load: { ...load, weightLbs: null } as unknown as Load })).toMatchObject({ state: "warning", detail: "weightUnknown" });
  });
});

describe("isTruckBlocked", () => {
  it("blocks only what the backend is sure to refuse", () => {
    expect(isTruckBlocked(load, undefined)).toBe(false);
    expect(isTruckBlocked(load, truck)).toBe(false);
    expect(isTruckBlocked(load, { ...truck, vehicleCapacity: 3999 })).toBe(true);
    expect(isTruckBlocked(load, { ...truck, status: "in_use" })).toBe(true);
    expect(isTruckBlocked({ ...load, isHazmat: true }, truck)).toBe(true);
    expect(isTruckBlocked({ ...load, isHazmat: true }, { ...truck, isHazmatPlacarded: true })).toBe(false);
  });
});

describe("reasoning text", () => {
  it("reads the arrival time only from the formula's own sentence", () => {
    expect(suggestionEta({ ...suggestion, reasoning: "ETA 2026-11-20T17:59:18Z; deadhead 7.5 mi" })).toBe("2026-11-20T17:59:18Z");
    expect(suggestionEta({ ...suggestion, reasoning: "Xe gần, ETA 2026-11-20T17:59:18Z" })).toBeNull();
  });

  it("says AI wrote it only when the backend says so", () => {
    expect(isWrittenByAi({ ...suggestion, confidence: "HIGH" })).toBe(true);
    expect(isWrittenByAi({ ...suggestion, confidence: "DETERMINISTIC" })).toBe(false);
    expect(isWrittenByAi({ ...suggestion, confidence: undefined })).toBe(false);
  });
});
