/** Lập bảng lương từ quyết toán đã khóa và mở lại bảng đã lập. */
import type { CustomParams } from "@refinedev/core";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/httpError";
import { PayrollEntryPage } from "@/pages/payroll/PayrollEntryPage";
import { renderFinance } from "@/tests/fixtures/FinanceTestHarness";
import { payroll, payrollId } from "@/tests/fixtures/payroll";
import { settlement, settlementId } from "@/tests/fixtures/settlement";

vi.mock("@/hooks/auth/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "tenant-finance" } }) }));
vi.mock("@/hooks/auth/useCurrentUser", () => ({ useCurrentUser: () => ({ data: { id: "user-1", tenantKey: "tenant-finance" } }) }));
vi.mock("@/hooks/payroll/usePayrollSettlements", () => ({
  usePayrollSettlements: () => ({
    allowed: true, checkingAccess: false, isError: false, isFetching: false, refetch: vi.fn(),
    data: { data: [{ ...settlement, currency: "VND", settlementNet: "811", status: "LOCKED" }], meta: { pagination: { total: 1 } } },
  }),
}));

const periods = [
  { endDate: "2026-09-30", id: payroll.payPeriodId, paymentDate: "2026-10-05", periodCode: "2026-09", startDate: "2026-09-01", status: "OPEN" },
  { endDate: "2026-08-31", id: "44444444-4444-4444-8444-444444444445", paymentDate: null, periodCode: "2026-08", startDate: "2026-08-01", status: "CLOSED" },
];
const RECENT_KEY = "logisticsx.recentPayrolls.tenant-finance.user-1";
const page = (
  <Routes>
    <Route element={<PayrollEntryPage />} path="/payroll" />
    <Route element={<p>Opened reconciliation</p>} path="/payroll/reconciliation" />
    <Route element={<p>Opened run</p>} path="/payroll/:id" />
  </Routes>
);
/** Kỳ lương luôn có; phần còn lại do từng bài kiểm thử trả. */
const show = (request: (options: CustomParams) => Promise<unknown>, { role, url = `/payroll?payPeriodId=${payroll.payPeriodId}` }: { role?: string; url?: string } = {}) =>
  renderFinance(page, async (options) => (options.url.endsWith("/pay-periods") ? periods : request(options)), { initialEntries: [url], role });
const fill = async () => {
  fireEvent.click(await screen.findByRole("checkbox", { name: "Select the settlement of Driver Contract" }));
  fireEvent.click(screen.getByRole("button", { name: "Calculate payroll" }));
  const dialog = await screen.findByRole("dialog");
  return { confirm: within(dialog).getByRole("button", { name: "Calculate payroll" }), dialog };
};

describe("PayrollEntryPage", () => {
  beforeEach(() => localStorage.clear());

  it("mở bảng lương từ địa chỉ dán vào, không hỏi backend danh sách chưa có", async () => {
    const request = vi.fn(async () => payroll);
    await show(request);
    const address = await screen.findByLabelText("Paste the payroll address or number");
    fireEvent.change(address, { target: { value: "bad-id" } });
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(await screen.findByText("That is not a payroll address or number")).toBeInTheDocument();
    fireEvent.change(address, { target: { value: `https://app.example/payroll/${payrollId}` } });
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(await screen.findByText("Opened run")).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });

  it("bảng đã mở trên máy này hiện tên kỳ và trạng thái đang có, bỏ khỏi danh sách được", async () => {
    localStorage.setItem(RECENT_KEY, JSON.stringify([payrollId]));
    await show(async () => ({ ...payroll, status: "IN_REVIEW" }));
    expect(await screen.findByRole("link", { name: "Payroll for September 2026" })).toHaveAttribute("href", `/payroll/${payrollId}`);
    expect(screen.getByRole("status", { name: "Awaiting approval" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remove from list" }));
    expect(await screen.findByText("No payroll has been opened on this device.")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(RECENT_KEY) ?? "")).toEqual([]);
  });

  it("mở trang đối soát chi trả mà không tải trước dữ liệu của trang đó", async () => {
    const request = vi.fn(async () => payroll);
    await show(request);
    fireEvent.click(await screen.findByRole("link", { name: "Match payouts" }));
    expect(await screen.findByText("Opened reconciliation")).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });

  it("chọn sẵn kỳ và ngày trả lương, xác nhận rồi mới gửi, xong thì mở bảng vừa lập", async () => {
    const request = vi.fn<(options: CustomParams) => Promise<unknown>>().mockResolvedValue(payroll);
    await show(request);
    const { confirm, dialog } = await fill();
    expect(within(dialog).getByText(/from 1 settlement, ₫811 in total/)).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
    fireEvent.click(confirm);
    expect(await screen.findByText("Opened run")).toBeInTheDocument();
    expect(request.mock.calls[0]?.[0]).toMatchObject({
      method: "post",
      payload: { currency: "VND", effectiveDate: "2026-10-05", idempotencyKey: expect.any(String), payPeriodId: payroll.payPeriodId, settlementIds: [settlementId] },
      url: "/api/payroll/runs/calculate",
    });
  });

  it("chỉ cho chọn kỳ đang mở", async () => {
    await show(async () => payroll, { url: "/payroll" });
    fireEvent.mouseDown(await screen.findByLabelText("Pay period"));
    expect(await screen.findAllByText(/2026/, { selector: ".ant-select-item-option-content" })).toHaveLength(1);
  });

  it("lỗi rồi gửi lại vẫn cùng nội dung và cùng khóa", async () => {
    const request = vi.fn<(options: CustomParams) => Promise<unknown>>()
      .mockRejectedValueOnce(new ApiHttpError({ code: "CURRENCY_MISMATCH", message: "Source mismatch", requestId: "calculate-request", statusCode: 409 }))
      .mockResolvedValueOnce(payroll);
    await show(request);
    const { confirm, dialog } = await fill();
    fireEvent.click(confirm);
    expect(await within(dialog).findByText(/Currencies do not match\./)).toBeInTheDocument();
    expect(within(dialog).getByText(/calculate-request/)).toBeInTheDocument();
    fireEvent.click(confirm);
    expect(await screen.findByText("Opened run")).toBeInTheDocument();
    expect(request.mock.calls[0]?.[0].payload).toEqual(request.mock.calls[1]?.[0].payload);
  });

  it("tài xế không vào được và không tải gì", async () => {
    const request = vi.fn(async () => payroll);
    await show(request, { role: "DRIVER" });
    expect(await screen.findByText("Access denied")).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });

  it("chưa chọn quyết toán thì chưa hỏi xác nhận", async () => {
    const request = vi.fn(async () => payroll);
    await show(request);
    fireEvent.click(await screen.findByRole("button", { name: "Calculate payroll" }));
    expect(await screen.findByText("Choose at least one settlement")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });

  it("bấm hai lần chỉ gửi một lần", async () => {
    let finish: (value: unknown) => void = () => undefined;
    const request = vi.fn(() => new Promise<unknown>((resolve) => { finish = resolve; }));
    await show(request);
    const { confirm, dialog } = await fill();
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeDisabled();
    finish(payroll);
    expect(await screen.findByText("Opened run")).toBeInTheDocument();
  });
});
