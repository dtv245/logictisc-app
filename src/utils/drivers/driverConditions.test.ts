import { describe, expect, it } from "vitest";

import { driverConditions } from "@/utils/drivers/driverConditions";
import type { PaperDue } from "@/utils/drivers/driverPapers";

const due = (state: PaperDue["state"]) => ({ days: 0, state, tone: "success" }) as PaperDue;
const states = (source: Partial<Parameters<typeof driverConditions>[0]>) =>
  Object.fromEntries(
    driverConditions({
      availability: "AVAILABLE", hasOpenTrip: false, papers: [{ due: due("VALID"), kind: "LICENSE" }, { due: due("VALID"), kind: "HEALTH_CHECK" }], ...source,
    }).map(({ kind, state }) => [kind, state]),
  );

describe("driverConditions", () => {
  it("đủ giấy, đang rảnh và chưa quá giờ thì đạt hết", () => {
    expect(states({ weekMinutes: 1290 })).toEqual({ availability: "ok", HEALTH_CHECK: "ok", LICENSE: "ok", trip: "ok", week: "ok" });
  });

  it("giấy quá hạn hoặc khám không đạt là lỗi, sắp hết hạn chỉ là nhắc", () => {
    expect(states({ papers: [{ due: due("over"), kind: "LICENSE" }, { due: due("left"), kind: "HEALTH_CHECK" }] })).toMatchObject({ HEALTH_CHECK: "warn", LICENSE: "fail" });
    expect(states({ healthConclusion: "UNFIT" })).toMatchObject({ HEALTH_CHECK: "fail", LICENSE: "ok" });
  });

  it("nghỉ phép là lỗi, đang có chuyến hoặc quá 48 giờ là nhắc", () => {
    expect(states({ availability: "ON_LEAVE", hasOpenTrip: true, weekMinutes: 2880 })).toMatchObject({ availability: "fail", trip: "warn", week: "warn" });
  });

  it("chưa biết giờ làm thì không kết luận gì về giờ làm", () => {
    expect(states({})).not.toHaveProperty("week");
  });
});
