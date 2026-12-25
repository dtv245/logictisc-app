import type { CustomParams } from "@refinedev/core";
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PaymentCommandForm } from "@/components/payments/PaymentCommandForm";
import { createPaymentCommands } from "@/api/payments/paymentCommands";
import { renderFinance } from "@/tests/fixtures/FinanceTestHarness";

describe("Payment activation", () => {
  it("dormant Payment forms make no production request", async () => {
    const request = vi.fn();
    await renderFinance(
      <>
        <PaymentCommandForm action="create" runtimeVerified={false} />
        <PaymentCommandForm action="edit" id="payment" runtimeVerified={false} />
        <PaymentCommandForm action="cancel" id="payment" runtimeVerified={false} />
      </>,
      request,
    );
    expect(screen.getAllByText("Waiting for backend runtime verification")).toHaveLength(3);
    expect(request).not.toHaveBeenCalled();
  });

  it("sends a pending payment once with an idempotency key, through the payment command", async () => {
    const request = vi.fn<(options: CustomParams) => Promise<unknown>>(async () => ({ id: "payment-1", status: "PENDING", invoiceId: "invoice-1" }));
    const values = { invoiceId: "invoice-1", amountAmount: "5000", amountCurrency: "VND", billingAddressLine1: "1 A", billingAddressCity: "HCM", billingAddressState: "HCM", billingAddressZipCode: "700000", billingAddressCountry: "VN" };
    const commands = createPaymentCommands(async (options) => ({ data: await request(options as CustomParams) as never }));
    await Promise.all([commands.create(values), commands.create(values)]);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]?.[0]).toMatchObject({ url: "/api/payments", method: "post", payload: { status: "PENDING", amountAmount: 5000, idempotencyKey: expect.any(String) } });
    expect(request.mock.calls[0]?.[0].payload).not.toHaveProperty("recordedAt");
  });
});
