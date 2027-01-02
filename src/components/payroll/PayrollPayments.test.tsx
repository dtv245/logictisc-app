/** Hẹn chi trả đúng số thực nhận, gửi lại giữ nguyên khóa, chỉ hiện việc làm được. */
import type { CustomParams } from "@refinedev/core";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PayrollPayments } from "@/components/payroll/PayrollPayments";
import { ApiHttpError } from "@/lib/httpError";
import { renderFinance } from "@/tests/fixtures/FinanceTestHarness";
import { payment, payroll } from "@/tests/fixtures/payroll";

vi.mock("@/hooks/auth/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "tenant-finance" } }) }));

const item = payroll.items[0]!;
const show = (status: string, request: (options: CustomParams) => Promise<unknown>, role = "ADMIN") =>
  renderFinance(<PayrollPayments item={item} run={{ ...payroll, status }} />, request, { role });

describe("chi trả cho một tài xế", () => {
  it("hẹn trả lại đúng số thực nhận, lỗi rồi gửi lại vẫn cùng một khóa", async () => {
    let isScheduled = false;
    const payloads: unknown[] = [];
    await show("LOCKED", async (options) => {
      if (options.method === "get") return isScheduled ? [{ ...payment, status: "SCHEDULED" }] : [payment];
      payloads.push(options.payload);
      if (payloads.length === 1) {
        throw new ApiHttpError({ code: "PAYMENT_PROVIDER_NOT_CONFIGURED", message: "Provider unavailable", requestId: "provider-request", statusCode: 409 });
      }
      isScheduled = true;
      return { ...payment, status: "SCHEDULED" };
    });

    fireEvent.click(await screen.findByRole("button", { name: "Schedule again" }));
    const dialog = await screen.findByRole("dialog");
    const submit = within(dialog).getByRole("button", { name: "Schedule again" });
    expect(within(dialog).getByText(/811.21/)).toBeInTheDocument();
    fireEvent.click(submit);
    await within(dialog).findAllByText(/Please select|Please enter/);
    expect(payloads).toHaveLength(0);

    fireEvent.mouseDown(within(dialog).getByLabelText("Payment method"));
    fireEvent.click(await screen.findByText("Bank transfer", { selector: ".ant-select-item-option-content" }));
    fireEvent.change(within(dialog).getByLabelText("Bank or payout provider"), { target: { value: "configured-bank" } });
    fireEvent.change(within(dialog).getByLabelText("Account number or recipient ID"), { target: { value: "account-reference" } });
    fireEvent.click(submit);
    expect(await within(dialog).findByText(/Configure an authoritative payment provider before dispatch\./)).toBeInTheDocument();
    expect(within(dialog).getByText(/provider-request/)).toBeInTheDocument();
    fireEvent.click(submit);

    await waitFor(() => expect(payloads).toHaveLength(2));
    expect(payloads[0]).toEqual(payloads[1]);
    expect(payloads[0]).toEqual({ destinationReference: "account-reference", idempotencyKey: expect.any(String), paymentMethod: "BANK_TRANSFER", providerKey: "configured-bank" });
    await waitFor(() => expect(screen.queryByRole("button", { name: "Schedule again" })).not.toBeInTheDocument());
  });

  it("đã trả thì không hẹn lại, trả tay thì không có lệnh gửi", async () => {
    const paid = await show("PAYMENT_SCHEDULED", async () => [{ ...payment, status: "SUCCEEDED" }]);
    await screen.findByRole("status", { name: "Paid" });
    expect(screen.queryByRole("button", { name: /Schedule/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Send payout" })).not.toBeInTheDocument();
    paid.unmount();

    await show("PAYMENT_SCHEDULED", async () => [{ ...payment, paymentMethod: "MANUAL", status: "SCHEDULED" }]);
    await screen.findByRole("status", { name: "Scheduled" });
    expect(screen.queryByRole("button", { name: "Send payout" })).not.toBeInTheDocument();
  });

  it("che số tham chiếu và nói lý do ngân hàng từ chối", async () => {
    await show("LOCKED", async () => [payment]);
    expect(await screen.findByText("Bank declined")).toBeInTheDocument();
    expect(screen.getByText("Reference ••••6789")).toBeInTheDocument();
    expect(screen.queryByText(new RegExp(payment.providerReference!))).not.toBeInTheDocument();
  });

  it("chưa hẹn lần nào thì nói rõ, tải lỗi thì thử lại được", async () => {
    const request = vi.fn().mockRejectedValueOnce(new ApiHttpError({ code: "SERVER_ERROR", message: "Down", requestId: null, statusCode: 500 })).mockResolvedValueOnce([]);
    await show("LOCKED", request);
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByText("No payout has been scheduled.")).toBeInTheDocument();
  });
});
