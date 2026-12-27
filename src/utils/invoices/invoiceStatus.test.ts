import { describe, expect, it } from "vitest";

import { invoiceOverdueDays, isInvoiceCollectible, isInvoiceIssued, isInvoiceOverdue } from "@/utils/invoices/invoiceStatus";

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

  it("đếm số ngày quá hạn theo lịch, không theo giờ", () => {
    expect(invoiceOverdueDays({ dueDate: "2026-10-07T00:00:00Z", status: "ISSUED" }, "2026-10-12")).toBe(5);
    expect(invoiceOverdueDays({ dueDate: "2026-10-12T00:00:00Z", status: "ISSUED" }, "2026-10-12")).toBe(0);
  });

  it("chỉ ghi tiền về cho hóa đơn đã phát hành, còn nợ và không phải hóa đơn giảm trừ", () => {
    const invoice = { id: "1", number: 1, status: "SENT", type: "CUSTOMER" };
    expect(isInvoiceCollectible(invoice)).toBe(true);
    expect(isInvoiceCollectible({ ...invoice, status: "PAID" })).toBe(false);
    expect(isInvoiceCollectible({ ...invoice, status: "DRAFT" })).toBe(false);
    expect(isInvoiceCollectible({ ...invoice, economicSign: -1 })).toBe(false);
    expect(isInvoiceCollectible({ ...invoice, invoicePurpose: "CREDIT" })).toBe(false);
  });
});
