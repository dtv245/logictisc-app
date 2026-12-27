import { describe, expect, it } from "vitest";

import { paymentStep, summarizePayments } from "@/utils/payments/paymentStatus";

const payment = (status: string, amountAmount: number) =>
  ({ amountAmount, amountCurrency: "VND", id: status, invoiceId: "invoice-1", status });

describe("paymentStatus", () => {
  it("trạng thái lạ coi là chưa đối chiếu, không tính là đã thu", () => {
    expect(["COMPLETED", "paid", "SUCCEEDED", "SETTLED"].map((status) => paymentStep({ status }))).toEqual(Array(4).fill("settled"));
    expect(["CANCELLED", "VOID"].map((status) => paymentStep({ status }))).toEqual(["cancelled", "cancelled"]);
    expect(["PENDING", "FAILED"].map((status) => paymentStep({ status }))).toEqual(["pending", "pending"]);
  });

  it("còn phải thu chỉ trừ tiền đã đối chiếu, thu thừa thì là 0", () => {
    const invoice = { totalAmount: 12_960_000 };
    expect(summarizePayments(invoice, [payment("COMPLETED", 5_000_000), payment("PENDING", 2_000_000), payment("CANCELLED", 1_000_000)]))
      .toEqual({ collected: 5_000_000, outstanding: 7_960_000, pending: 2_000_000 });
    expect(summarizePayments(invoice, [payment("PAID", 13_000_000)]).outstanding).toBe(0);
  });
});
