import { describe, expect, it } from "vitest";

import type { DriverStop, DriverTrip } from "@/types/driver-trip/driverTrip.types";
import { applyDriverAction, currentStop, metersBetween, nextStep } from "@/utils/driver-trip/driverTrip";

const stop = (id: string, kind: DriverStop["kind"], times: DriverStop["times"] = {}) => ({ id, kind, refusalReason: null, times }) as DriverStop;
const trip = (...stops: DriverStop[]) => ({ acceptedAt: null, incident: null, stops }) as unknown as DriverTrip;
const AT = "2026-12-24T11:46:00Z";
const LATER = "2026-12-24T12:00:00Z";
const proof = { at: AT, damaged: 0, photos: [], position: null, received: 5, signerName: "Khoa", stopId: "a", type: "proof" } as const;

describe("các bước ở một điểm dừng", () => {
  it.each([
    ["delivery", ["arrived", "started", "counted", "signed", "departed"]],
    ["pickup", ["arrived", "started", "counted", "departed"]],
    ["rest", ["arrived", "departed"]],
  ] as const)("%s đi đúng thứ tự", (kind, steps) => {
    let current = stop("a", kind);
    for (const step of steps) {
      expect(nextStep(current)).toBe(step);
      current = { ...current, times: { ...current.times, [step]: AT } };
    }
    expect(nextStep(current)).toBeUndefined();
  });

  it("điểm đang làm là điểm đầu tiên chưa rời đi", () => {
    expect(currentStop(trip(stop("a", "pickup", { departed: AT }), stop("b", "delivery")))?.id).toBe("b");
    expect(currentStop(trip(stop("a", "pickup", { departed: AT })))).toBeUndefined();
  });
});

describe("chuyến sau mỗi lần bấm", () => {
  it("bấm lại một bước thì giữ giờ bấm đầu tiên", () => {
    const once = applyDriverAction(trip(stop("a", "delivery")), { at: AT, position: null, step: "arrived", stopId: "a", type: "step" });
    const twice = applyDriverAction(once, { at: LATER, position: null, step: "arrived", stopId: "a", type: "step" });
    expect(twice.stops[0].times).toEqual({ arrived: AT });
  });

  it("có chữ ký thì gửi biên bản xong là rời điểm", () => {
    const next = applyDriverAction(trip(stop("a", "delivery")), { ...proof, refusalReason: null });
    expect(next.stops[0].times).toEqual({ departed: AT, signed: AT });
  });

  it("không ký thì còn ở lại điểm, chờ văn phòng quyết định", () => {
    const next = applyDriverAction(trip(stop("a", "delivery")), { ...proof, refusalReason: "Thiếu hóa đơn", signerName: null });
    expect(next.stops[0]).toMatchObject({ refusalReason: "Thiếu hóa đơn", times: { signed: AT } });
    expect(next.stops[0].times.departed).toBeUndefined();
  });

  it("báo cáo chưa tới văn phòng thì chưa có tiến độ xử lý", () => {
    const next = applyDriverAction(trip(), {
      at: AT, canDrive: false, description: "Nổ lốp", hasInjury: false, incidentType: "BREAKDOWN", photos: [], position: null, type: "incident",
    });
    expect(next.incident).toEqual({ description: "Nổ lốp", progress: null, sentAt: AT, type: "BREAKDOWN" });
    expect(applyDriverAction(next, { at: LATER, type: "resume" }).incident).toBeNull();
  });
});

it("đo khoảng cách theo mét", () => {
  expect(metersBetween([105.75, 10], [105.75, 10])).toBe(0);
  expect(metersBetween([105.75, 10], [105.75, 10.01])).toBeCloseTo(1112, 0);
});
