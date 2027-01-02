/** Đối soát chi trả: phân trang ở backend, che số tham chiếu, ghi kết quả phải có đủ chứng cứ. */
import type { CustomParams } from "@refinedev/core";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/httpError";
import { PayrollReconciliationPage } from "@/pages/payroll/PayrollReconciliationPage";
import { renderFinance } from "@/tests/fixtures/FinanceTestHarness";
import { payment } from "@/tests/fixtures/payroll";

vi.mock("@/hooks/auth/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "tenant-finance" } }) }));

const evidenceCase = {
  amount: "811.21", caseEventId: "88888888-8888-4888-8888-888888888888", currency: "EUR", occurredAt: "2026-10-02T10:00:00Z", outcome: "SUCCEEDED", paymentId: payment.id,
  paymentStatus: "PROCESSING", providerKey: "configured-bank", providerReference: "sensitive-bank-ref-987654321", reason: "Verify bank evidence", sourceKey: "case-source",
};
const cases = { content: [evidenceCase], number: 0, size: 20, totalElements: 52 };
const pageOf = ({ query }: CustomParams) => (typeof query === "object" && query !== null && "page" in query ? query.page : 0);

describe("PayrollReconciliationPage", () => {
  it("lấy từng trang từ backend và che số tham chiếu ngân hàng", async () => {
    const request = vi.fn(async (options: CustomParams) => ({ ...cases, number: pageOf(options) }));
    await renderFinance(<PayrollReconciliationPage />, request);
    expect(await screen.findByText("Verify bank evidence")).toBeInTheDocument();
    expect(screen.getByText("••••4321")).toBeInTheDocument();
    expect(screen.queryByText(evidenceCase.providerReference)).not.toBeInTheDocument();
    expect(request.mock.calls[0]?.[0]).toMatchObject({ method: "get", query: { page: 0, size: 10 }, url: "/api/payroll/reconciliation-cases" });
    fireEvent.click(screen.getByTitle("Next Page"));
    await waitFor(() => expect(request.mock.calls.map(([options]) => options.query)).toContainEqual({ page: 1, size: 10 }));
  });

  it("mã lý do được giải thích, mã lạ vẫn kèm mã để báo hỗ trợ", async () => {
    await renderFinance(<PayrollReconciliationPage />, async () => ({
      ...cases,
      content: [{ ...evidenceCase, reason: "PAYMENT_CASE_UNRESOLVED" }, { ...evidenceCase, caseEventId: "case-2", reason: "UNKNOWN_CODE" }],
    }));
    expect(await screen.findByText(/The outcome of this payout is unclear/)).toBeInTheDocument();
    expect(screen.getByText(/Send code UNKNOWN_CODE to support/)).toBeInTheDocument();
  });

  it("ghi kết quả phải điền đủ, lỗi rồi gửi lại giữ nguyên nội dung, bấm hai lần chỉ gửi một lần", async () => {
    const posts: CustomParams[] = [];
    let finish: (value: unknown) => void = () => undefined;
    const request = vi.fn(async (options: CustomParams) => {
      if (options.method === "get") return cases;
      posts.push(options);
      if (posts.length === 1) throw new ApiHttpError({ code: "BANK_COUNTERPARTY_MISMATCH", message: "Verify destination", requestId: "case-conflict", statusCode: 409 });
      return new Promise((resolve) => { finish = resolve; });
    });
    await renderFinance(<PayrollReconciliationPage />, request);
    fireEvent.click(await screen.findByRole("button", { name: "Record bank result" }));
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", { name: "Record bank result" });
    fireEvent.click(confirm);
    expect(await within(dialog).findAllByText(/Please enter|Please select/)).not.toHaveLength(0);
    expect(posts).toHaveLength(0);

    for (const [label, value] of [
      ["Bank", "verified-bank"], ["Transaction number on the statement", "unique-bank-transaction"], ["Recipient account number", "explicit-destination"],
      ["Statement file name or number", "bank-statement-101"], ["Reason", "Verified statement"], ["Amount", "811.21"],
    ] as const) fireEvent.change(within(dialog).getByLabelText(label), { target: { value } });
    fireEvent.mouseDown(within(dialog).getByLabelText("Result on the statement"));
    fireEvent.click(await screen.findByText("Paid", { selector: ".ant-select-item-option-content" }));
    const time = within(dialog).getByLabelText("Transaction time");
    fireEvent.change(time, { target: { value: "02/10/2026 10:00" } });
    fireEvent.keyDown(time, { code: "Enter", key: "Enter" });
    fireEvent.click(confirm);
    const mismatch = await within(dialog).findByText(/The bank counterparty does not match the scheduled destination\./);
    // Lỗi của ô nào nằm dưới ô đó, không lặp lại ở đầu hộp.
    expect(mismatch.closest(".ant-form-item")).toContainElement(within(dialog).getByLabelText("Recipient account number"));
    expect(within(dialog).queryByTestId("modal-error-alert")).not.toBeInTheDocument();

    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(posts).toHaveLength(2));
    expect(posts[0]?.payload).toEqual(posts[1]?.payload);
    expect(posts[0]).toMatchObject({
      method: "post",
      payload: {
        amount: "811.21", bankSource: "verified-bank", caseEventId: evidenceCase.caseEventId, counterpartyReference: "explicit-destination", currency: "EUR",
        evidenceReference: "bank-statement-101", idempotencyKey: expect.any(String), occurredAt: expect.stringMatching(/^2026-10-02T/), outcome: "SUCCEEDED",
        reason: "Verified statement", transactionReference: "unique-bank-transaction",
      },
      url: `/api/payroll/payments/${payment.id}/reconcile-bank`,
    });
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeDisabled();
    finish({ eventId: "bank-event", payment: { ...payment, status: "SUCCEEDED" }, reason: null, sourceKey: "applied-evidence", status: "APPLIED" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("lỗi không thuộc ô nào hiện ở đầu hộp kèm mã yêu cầu", async () => {
    await renderFinance(<PayrollReconciliationPage />, async ({ method }) => {
      if (method === "get") return cases;
      throw new ApiHttpError({ code: "PAYMENT_RECONCILIATION_CASE_CLOSED", message: "Case closed", requestId: "case-conflict", statusCode: 409 });
    });
    fireEvent.click(await screen.findByRole("button", { name: "Record bank result" }));
    const dialog = await screen.findByRole("dialog");
    for (const [label, value] of [
      ["Bank", "verified-bank"], ["Transaction number on the statement", "unique-bank-transaction"], ["Recipient account number", "explicit-destination"],
      ["Statement file name or number", "bank-statement-101"], ["Reason", "Verified statement"], ["Amount", "811.21"],
    ] as const) fireEvent.change(within(dialog).getByLabelText(label), { target: { value } });
    fireEvent.mouseDown(within(dialog).getByLabelText("Result on the statement"));
    fireEvent.click(await screen.findByText("Paid", { selector: ".ant-select-item-option-content" }));
    const time = within(dialog).getByLabelText("Transaction time");
    fireEvent.change(time, { target: { value: "02/10/2026 10:00" } });
    fireEvent.keyDown(time, { code: "Enter", key: "Enter" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Record bank result" }));
    expect(await within(dialog).findByTestId("modal-error-alert")).toHaveTextContent("case-conflict");
  });

  it("người không làm lương thì không vào được và không tải gì", async () => {
    const request = vi.fn(async () => cases);
    await renderFinance(<PayrollReconciliationPage />, request, { role: "DISPATCHER" });
    expect(await screen.findByText("Access denied")).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });

  it("đang tải, chưa có gì và lỗi thử lại được đều phân biệt được", async () => {
    const loading = await renderFinance(<PayrollReconciliationPage />, () => new Promise(() => undefined));
    await screen.findByRole("heading", { name: "Match payouts" });
    expect(screen.queryByText("No payouts need matching")).not.toBeInTheDocument();
    loading.unmount();
    const empty = await renderFinance(<PayrollReconciliationPage />, async () => ({ ...cases, content: [], totalElements: 0 }));
    expect(await screen.findByText("No payouts need matching")).toBeInTheDocument();
    empty.unmount();
    const request = vi.fn()
      .mockRejectedValueOnce(new ApiHttpError({ code: "SERVER_ERROR", message: "Cases unavailable", requestId: "cases-request", statusCode: 500 }))
      .mockResolvedValueOnce(cases);
    await renderFinance(<PayrollReconciliationPage />, request);
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Verify bank evidence")).toBeInTheDocument();
  });
});
