import { describe, expect, it } from "vitest";

import { payroll, payrollId } from "@/tests/fixtures/payroll";
import type { PayrollItem } from "@/types/payroll/payroll.dto";
import { findPayrollId, isFullMonth, isPayrollLocked, payrollAmounts, payrollStep, payrollTotal } from "@/utils/payroll/payrollRows";

const item = (changes: Partial<PayrollItem> = {}): PayrollItem => ({ ...payroll.items[0]!, ...changes });

describe("số tiền của bảng lương", () => {
  it("khấu trừ là bảo hiểm, thuế và khoản khác; thực nhận lấy đúng số backend", () => {
    const amounts = payrollAmounts(item());
    expect(amounts.deductions?.toString()).toBe("21");
    expect(amounts.net?.toString()).toBe("811.21");
  });

  it("chưa tính được thuế thì để trống chứ không coi là 0, dù backend gửi số 0", () => {
    const amounts = payrollAmounts(item({ incomeTaxAmount: 0, insuranceAmount: null, netAmount: 0, taxAvailability: "UNAVAILABLE" }));
    expect(amounts).toMatchObject({ deductions: null, incomeTax: null, insurance: null, net: null });
    expect(amounts.gross?.toString()).toBe("777");
  });

  it("dòng cộng chỉ có khi mọi tài xế đều có số", () => {
    expect(payrollTotal([item(), item({ netAmount: "0.1" })], "net")?.toString()).toBe("811.31");
    expect(payrollTotal([item(), item({ netAmount: null })], "net")).toBeNull();
    expect(payrollTotal([], "net")).toBeNull();
  });
});

describe("bước của bảng lương", () => {
  it.each([["VALIDATION_REQUIRED", 0, false], ["CALCULATED", 1, false], ["IN_REVIEW", 2, false], ["APPROVED", 3, false], ["LOCKED", 4, true], ["PAYMENT_SCHEDULED", 4, true], ["COMPLETED", 5, true]] as const)(
    "%s đang ở bước %d", (status, step, isLocked) => {
      expect(payrollStep(status)).toBe(step);
      expect(isPayrollLocked(status)).toBe(isLocked);
    },
  );

  it("trạng thái lạ thì không đoán bước và không coi là đã khóa", () => {
    expect(payrollStep("ARCHIVED")).toBeUndefined();
    expect(isPayrollLocked("ARCHIVED")).toBe(false);
  });
});

describe("kỳ lương và mã bảng lương", () => {
  it("chỉ gọi theo tháng khi kỳ đúng từ ngày đầu tới ngày cuối tháng", () => {
    expect(isFullMonth({ endDate: "2026-11-30", startDate: "2026-11-01" })).toBe(true);
    expect(isFullMonth({ endDate: "2028-02-29", startDate: "2028-02-01" })).toBe(true);
    expect(isFullMonth({ endDate: "2026-12-15", startDate: "2026-12-01" })).toBe(false);
    expect(isFullMonth({ endDate: "2026-11-30", startDate: "2026-11-16" })).toBe(false);
  });

  it("tìm mã trong địa chỉ, trong số bảng lương hoặc mã trần", () => {
    for (const text of [payrollId, `PR-${payrollId}`, `https://app.example/payroll/${payrollId}?tab=1`, ` ${payrollId.toUpperCase()} `]) expect(findPayrollId(text)).toBe(payrollId);
    expect(findPayrollId("bảng lương tháng 11")).toBeUndefined();
  });
});
