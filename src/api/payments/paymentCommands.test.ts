import type { CustomParams } from "@refinedev/core";
import { describe, expect, it, vi } from "vitest";

import { createPaymentCommands } from "@/api/payments/paymentCommands";

const values = {
  invoiceId: "invoice-1", amountAmount: "5000", amountCurrency: "VND",
  billingAddressLine1: "1 A", billingAddressCity: "HCM", billingAddressState: "HCM", billingAddressZipCode: "700000", billingAddressCountry: "VN",
};

describe("lệnh ghi phiếu thu", () => {
  it("bấm hai lần chỉ gửi một phiếu đang chờ, kèm khóa chống ghi trùng", async () => {
    const request = vi.fn<(options: CustomParams) => Promise<unknown>>(async () => ({ id: "payment-1", status: "PENDING", invoiceId: "invoice-1" }));
    const commands = createPaymentCommands(async (options) => ({ data: await request(options as CustomParams) as never }));
    await Promise.all([commands.create(values), commands.create(values)]);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]?.[0]).toMatchObject({
      url: "/api/payments", method: "post", payload: { status: "PENDING", amountAmount: 5000, idempotencyKey: expect.any(String) },
    });
    expect(request.mock.calls[0]?.[0].payload).not.toHaveProperty("recordedAt");
  });
});
