import { describe, expect, it } from "vitest";

import { nextPeriod, periodAt, periodDays, previousPeriod } from "@/utils/drivers/attendancePeriod";

describe("kỳ chấm công", () => {
  it("tuần bắt đầu thứ Hai, kể cả khi ngày đang xem là Chủ nhật", () => {
    expect(periodAt("week", "2026-12-24")).toEqual({ from: "2026-12-21", to: "2026-12-27", unit: "week" });
    expect(periodAt("week", "2026-12-27")).toEqual({ from: "2026-12-21", to: "2026-12-27", unit: "week" });
    expect(periodDays(periodAt("week", "2026-12-24"))).toHaveLength(7);
  });

  it("chuyển kỳ qua được cuối năm và tháng Hai", () => {
    expect(nextPeriod(periodAt("week", "2026-12-28"))).toEqual({ from: "2027-01-04", to: "2027-01-10", unit: "week" });
    expect(nextPeriod(periodAt("month", "2026-12-24"))).toEqual({ from: "2027-01-01", to: "2027-01-31", unit: "month" });
    expect(previousPeriod(periodAt("month", "2027-03-31"))).toEqual({ from: "2027-02-01", to: "2027-02-28", unit: "month" });
  });
});
