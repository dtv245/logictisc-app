import { describe, expect, it } from "vitest";

import { taxOf, taxRateOf, toInvoiceApi } from "@/utils/invoices/invoicePayload";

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

describe("thuế theo mức", () => {
  it("làm tròn theo số lẻ của loại tiền", () => {
    expect(taxOf(1_234_567, 8, "VND")).toBe(98_765);
    expect(taxOf(100.1, 8, "USD")).toBe(8.01);
    expect(taxOf(null, 8, "VND")).toBe(0);
  });

  it("nhận ra mức thuế của hóa đơn cũ; số không khớp mức nào thì là tự nhập", () => {
    expect(taxRateOf(2_000_000, 160_000, "VND")).toBe(8);
    expect(taxRateOf(2_000_000, 0, "VND")).toBe(0);
    expect(taxRateOf(2_000_000, 200_001, "VND")).toBeUndefined();
  });
});
