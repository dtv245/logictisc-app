import i18next from "i18next";
import { beforeAll, describe, expect, it } from "vitest";

import { viMessages } from "@/locales";
import { payrollReasonText } from "@/utils/payroll/payrollReason";

const i18n = i18next.createInstance();
const text = (reason: string) => payrollReasonText(reason, i18n.t);

describe("lý do bảng lương hoặc lần chi trả bị dừng", () => {
  beforeAll(() => i18n.init({ interpolation: { escapeValue: false }, lng: "vi", resources: { vi: { translation: viMessages } } }));

  it("giải thích mã đã biết, giữ nguyên lời người viết", () => {
    expect(text("PAYMENT_LATE_OUTCOME_REQUIRES_RECONCILIATION")).toContain("kết quả muộn");
    expect(text("PAYMENT_CASE_UNRESOLVED")).toContain("chưa rõ kết quả");
    expect(text("Verify bank evidence")).toBe("Verify bank evidence");
  });

  it("mã lạ vẫn kèm mã để báo hỗ trợ", () => {
    expect(text("UNKNOWN_CODE")).toContain("UNKNOWN_CODE");
    expect(text("UNKNOWN_CODE")).toContain("hỗ trợ");
  });

  it("nhiều mã cách nhau bằng dấu phẩy thì giải thích từng mã", () => {
    const both = text("PAYROLL_JURISDICTION_NOT_CONFIGURED,PAYROLL_WORKER_CLASSIFICATION_NOT_CONFIGURED");
    expect(both).toContain(text("PAYROLL_JURISDICTION_NOT_CONFIGURED"));
    expect(both).toContain(text("PAYROLL_WORKER_CLASSIFICATION_NOT_CONFIGURED"));
    expect(both).not.toContain("PAYROLL_");
  });
});
