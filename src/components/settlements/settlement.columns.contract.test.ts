/** Số tiền, trạng thái và loại quyết toán ở danh sách: giữ đúng số backend trả và không để lẫn trạng thái. */
import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSettlementPeriod } from "@/hooks/settlements/useSettlementPeriod";
import { useSettlementText } from "@/hooks/settlements/useSettlementText";
import { driverSettlements } from "@/locales/driverSettlements";
import { setTestLocale } from "@/tests/testLocale";
import type { SettlementStatus } from "@/types/settlements/settlement.dto";
import { settlementStep } from "@/utils/settlements/settlementRows";
import { SETTLEMENT_STATUSES, SETTLEMENT_TYPES } from "@/utils/settlements/settlementStatus";
import { statusTone } from "@/utils/status/statusTone";

const PAY_PERIODS = [{ endDate: "2026-10-15", id: "pp-1", periodCode: "PP-2026-10A", startDate: "2026-10-01", status: "OPEN" }];
vi.mock("@/hooks/settlements/settlement.query", () => ({ usePayPeriods: () => ({ payPeriods: PAY_PERIODS }) }));

const ALL_STATUSES: readonly SettlementStatus[] = [...SETTLEMENT_STATUSES, "REVERSED", "CANCELLED"];

describe("số liệu của quyết toán", () => {
  beforeEach(() => setTestLocale("en"));
  const text = () => renderHook(() => useSettlementText()).result.current;

  it("ghi số tiền theo loại tiền, thiếu số thì gạch ngang chứ không ghi 0", () => {
    const { money } = text();
    expect(money(1250.5, "USD")).toBe("$1,250.50");
    expect(money("2500.00", "USD")).toBe("$2,500.00");
    expect(money(0, "USD")).toBe("$0.00");
    expect(money(1000, "VND")).toBe("₫1,000");
    for (const missing of [null, undefined, ""]) expect(money(missing, "USD")).toBe("—");
  });

  it("giữ nguyên số thập phân dài, thiếu loại tiền hoặc số đọc không được thì gạch ngang", () => {
    const { deduction, money } = text();
    expect(money("9007199254740993.12", "USD")).toBe("$9,007,199,254,740,993.12");
    expect(deduction("9007199254740993.12", "USD")).toBe("-$9,007,199,254,740,993.12");
    expect(money("120", undefined)).toBe("—");
    expect(money("invalid", "EUR")).toBe("—");
  });

  it("khoản trừ ghi ngược dấu, kể cả ở bản đảo có số âm", () => {
    const { deduction } = text();
    expect(deduction(150, "USD")).toBe("-$150.00");
    expect(deduction("-150", "USD")).toBe("$150.00");
    expect(deduction(0, "USD")).toBe("$0.00");
    expect(deduction(null, "USD")).toBe("—");
  });

  it("ghi kỳ lương bằng ngày, chưa đọc được kỳ thì ghi mã kỳ", () => {
    const period = renderHook(() => useSettlementPeriod()).result.current;
    expect(period({ payPeriodCode: "PP-2026-10A", payPeriodId: "pp-1" })).toBe("10/01/2026 to 10/15/2026");
    expect(period({ payPeriodCode: "PP-2026-09B", payPeriodId: "pp-0" })).toBe("PP-2026-09B");
    expect(period({ payPeriodCode: null, payPeriodId: "pp-0" })).toBe("—");
  });

  it("mỗi trạng thái và mỗi loại có tên riêng ở cả ba thứ tiếng", () => {
    for (const { status, types } of Object.values(driverSettlements)) {
      expect(new Set(ALL_STATUSES.map((value) => status[value])).size).toBe(ALL_STATUSES.length);
      expect(new Set(SETTLEMENT_TYPES.map((value) => types[value])).size).toBe(SETTLEMENT_TYPES.length);
    }
  });

  it("màu của trạng thái tách việc phải xử lý, việc chờ duyệt, việc đã trả và việc đã bỏ", () => {
    const toneOf = (status: SettlementStatus) => statusTone(status, "payroll");
    expect(toneOf("VALIDATION_REQUIRED")).toBe("urgent");
    expect(toneOf("IN_REVIEW")).toBe("warning");
    expect(toneOf("APPROVED")).toBe("processing");
    expect(toneOf("PAYMENT_SCHEDULED")).toBe("moving");
    expect(toneOf("PAID")).toBe("success");
    expect(toneOf("CANCELLED")).toBe("neutral");
  });

  it("đi đúng bốn bước, bản đã hủy hoặc đã đảo thì không còn bước nào", () => {
    expect(ALL_STATUSES.map(settlementStep)).toEqual([1, 1, 2, 3, 4, 4, 4, undefined, undefined]);
  });
});
