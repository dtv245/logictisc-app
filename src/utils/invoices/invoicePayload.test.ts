import { describe, expect, it } from "vitest";

import { toInvoiceApi } from "@/utils/invoices/invoicePayload";

describe("toInvoiceApi", () => {
  it("cộng tổng bằng Decimal và dùng một loại tiền cho cả ba số", () => {
    expect(toInvoiceApi({ notes: "x", subtotalAmount: 100.1, taxTotalAmount: 20.2, subtotalCurrency: "USD" })).toEqual({
      notes: "x",
      subtotalAmount: 100.1,
      subtotalCurrency: "USD",
      taxTotalAmount: 20.2,
      taxTotalCurrency: "USD",
      totalAmount: 120.3,
      totalCurrency: "USD",
    });
  });

  it("đổi sang VND thì bỏ phần lẻ của từng số trước khi cộng", () => {
    expect(toInvoiceApi({ subtotalAmount: 100.4, taxTotalAmount: 20.4, subtotalCurrency: "VND" })).toMatchObject({
      subtotalAmount: 100,
      taxTotalAmount: 20,
      totalAmount: 120,
    });
  });

  it("ô đang bỏ trống được tính là 0", () => {
    expect(toInvoiceApi({ subtotalAmount: null, taxTotalAmount: "" })).toMatchObject({
      subtotalAmount: 0,
      totalAmount: 0,
      totalCurrency: "VND",
    });
  });
});
