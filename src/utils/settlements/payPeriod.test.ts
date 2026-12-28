import dayjs from "dayjs";
import { describe, expect, it } from "vitest";

import { findOverlap, nextPayPeriod, payPeriodFrom } from "@/utils/settlements/payPeriod";

const period = (periodCode: string, startDate: string, endDate: string) => ({ endDate, id: periodCode, periodCode, startDate, status: "OPEN" });
const DECEMBER = period("2026-12", "2026-12-01", "2026-12-31");

describe("kỳ lương kế tiếp", () => {
  it("nối ngay sau kỳ cuối cùng, không cần danh sách xếp theo ngày", () => {
    expect(nextPayPeriod([DECEMBER, period("2026-11", "2026-11-01", "2026-11-30")])).toEqual({
      endDate: "2027-01-31", periodCode: "2027-01", startDate: "2027-01-01",
    });
  });

  it("chưa có kỳ nào thì lấy tháng sau", () => {
    expect(nextPayPeriod([], dayjs("2026-12-28"))).toEqual({ endDate: "2027-01-31", periodCode: "2027-01", startDate: "2027-01-01" });
  });

  it("kỳ nửa tháng thì điền nửa còn lại và không trùng mã", () => {
    expect(nextPayPeriod([period("2026-12", "2026-12-01", "2026-12-15")])).toEqual({
      endDate: "2026-12-31", periodCode: "2026-12-2", startDate: "2026-12-16",
    });
  });

  it("đổi ngày đầu thì cuối kỳ là ngày cuối của tháng đó, kể cả tháng hai", () => {
    expect(payPeriodFrom("2028-02-10", [])).toEqual({ endDate: "2028-02-29", periodCode: "2028-02", startDate: "2028-02-10" });
  });
});

describe("kỳ chồng ngày", () => {
  it.each([
    ["2026-12-31", "2027-01-31", true],
    ["2026-11-01", "2026-12-01", true],
    ["2026-11-01", "2027-02-01", true],
    ["2027-01-01", "2027-01-31", false],
    ["2026-11-01", "2026-11-30", false],
  ])("%s đến %s", (startDate, endDate, isOverlap) => {
    expect(findOverlap({ endDate, startDate }, [DECEMBER])).toBe(isOverlap ? DECEMBER : undefined);
  });
});
