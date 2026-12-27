import { describe, expect, it } from "vitest";

import { isInvoiceIssued, isInvoiceOverdue } from "@/utils/invoices/invoiceStatus";

describe("invoiceStatus", () => {
  it("nháp, chờ duyệt và đã hủy chưa phải hóa đơn đã phát hành", () => {
    expect(["ISSUED", "sent", "PARTIALLY_PAID", "PAID"].every((status) => isInvoiceIssued({ status }))).toBe(true);
    expect(["DRAFT", "PENDING_APPROVAL", "CANCELLED"].some((status) => isInvoiceIssued({ status }))).toBe(false);
  });

  it("quá hạn từ ngày sau hạn trả, trừ hóa đơn đã trả đủ hoặc chưa phát hành", () => {
    expect(isInvoiceOverdue({ dueDate: "2026-12-23", status: "SENT" }, "2026-12-24")).toBe(true);
    expect(isInvoiceOverdue({ dueDate: "2026-12-24", status: "SENT" }, "2026-12-24")).toBe(false);
    expect(isInvoiceOverdue({ dueDate: "2026-12-01", status: "PAID" }, "2026-12-24")).toBe(false);
    expect(isInvoiceOverdue({ dueDate: "2026-12-01", status: "DRAFT" }, "2026-12-24")).toBe(false);
    expect(isInvoiceOverdue({ dueDate: null, status: "SENT" }, "2026-12-24")).toBe(false);
  });
});
