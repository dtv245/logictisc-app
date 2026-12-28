/** Một bảng lương: số đúng backend, các bước duyệt, phiếu lương và chi trả trong ngăn bên. */
import type { CustomParams } from "@refinedev/core";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/httpError";
import { PayrollRunShow } from "@/pages/payroll/PayrollRunShow";
import { renderFinance } from "@/tests/fixtures/FinanceTestHarness";
import { payment, payroll, payrollId } from "@/tests/fixtures/payroll";
import { payslip, payslipId } from "@/tests/fixtures/payslip";
import { settlement, settlementId } from "@/tests/fixtures/settlement";
import type { PayrollRun } from "@/types/payroll/payroll.dto";

vi.mock("@/hooks/auth/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "tenant-finance" } }) }));
vi.mock("@/hooks/auth/useCurrentUser", () => ({ useCurrentUser: () => ({ data: { id: "user-1", tenantKey: "tenant-finance" } }) }));

const item = payroll.items[0]!;
const periods = [{ endDate: "2026-09-30", id: payroll.payPeriodId, paymentDate: null, periodCode: "2026-09", startDate: "2026-09-01", status: "OPEN" }];
const page = (
  <Routes>
    <Route element={<PayrollRunShow />} path="/payroll/:id" />
    <Route element={<p>Opened payslip</p>} path={`/payslips/${payslipId}`} />
  </Routes>
);
/** Tên kỳ và tên tài xế đọc riêng; `request` chỉ nhận các lời gọi của bảng lương. */
const show = (request: (options: CustomParams) => Promise<unknown>, { role, url = `/payroll/${payrollId}` }: { role?: string; url?: string } = {}) =>
  renderFinance(page, async (options) => {
    if (options.url.endsWith("/pay-periods")) return periods;
    if (options.url.endsWith("/driver-settlements")) return [settlement];
    return request(options);
  }, { initialEntries: [url], role });
const heading = () => screen.findByRole("heading", { name: "Payroll for September 2026" });

describe("PayrollRunShow", () => {
  beforeEach(() => localStorage.clear());

  it("giữ đúng thực nhận của backend, chỉ tải chi trả khi mở phiếu của tài xế", async () => {
    const request = vi.fn(async (options: CustomParams) => (options.url.endsWith("payments") ? [payment] : { ...payroll, status: "LOCKED" }));
    await show(request);
    await heading();
    expect(screen.getByTestId(`${item.id}-net`)).toHaveTextContent("811.21");
    expect(screen.getByTestId(`${item.id}-deductions`)).toHaveTextContent("21.00");
    expect(request).toHaveBeenCalledTimes(1);

    fireEvent.click(await screen.findByText("Driver Contract"));
    const drawer = await screen.findByRole("dialog");
    expect(within(drawer).getByText("Payslip for Driver Contract")).toBeInTheDocument();
    expect(within(drawer).getByTestId("payslip-net")).toHaveTextContent("811.21");
    expect(within(drawer).getByRole("link", { name: "Open settlement 1" })).toHaveAttribute("href", `/settlements/${settlementId}`);
    expect(await within(drawer).findByText("Bank declined")).toBeInTheDocument();
    expect(request.mock.calls[1]?.[0].url).toBe(`/api/payroll/items/${item.id}/payments`);
  });

  it("nhớ bảng vừa mở để tìm lại ở trang Bảng lương", async () => {
    await show(async () => payroll);
    await heading();
    expect(JSON.parse(localStorage.getItem("logisticsx.recentPayrolls.tenant-finance.user-1") ?? "")).toEqual([payrollId]);
  });

  it("chưa tính được thuế thì nói lý do, để trống số và không cho duyệt hay khóa", async () => {
    const blocked: PayrollRun = {
      ...payroll, status: "VALIDATION_REQUIRED", validationReason: "PAYROLL_JURISDICTION_NOT_CONFIGURED",
      items: [{ ...item, incomeTaxAmount: 0, insuranceAmount: null, jurisdiction: null, netAmount: null, taxAvailability: "UNAVAILABLE", validationReason: "PAYROLL_JURISDICTION_NOT_CONFIGURED" }],
    };
    await show(async () => blocked);
    expect(await screen.findByText("Pay could not be calculated for 1 driver")).toBeInTheDocument();
    expect(screen.getByText(/Payroll jurisdiction is not configured\./)).toBeInTheDocument();
    expect(screen.getByTestId(`${item.id}-net`)).toHaveTextContent("—");
    expect(screen.getByTestId(`${item.id}-deductions`)).toHaveTextContent("—");
    expect(await screen.findByRole("button", { name: "Recalculate" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Approve payroll" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Lock payroll" })).not.toBeInTheDocument();
  });

  it.each(["LOCKED", "COMPLETED"])("%s chỉ còn xem, khóa sổ không bị coi là đã trả tiền", async (status) => {
    await show(async () => ({ ...payroll, status }));
    await heading();
    expect(screen.queryByRole("button", { name: "Recalculate" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Lock payroll" })).not.toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Paid" })).not.toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Not paid" })).toBeInTheDocument();
  });

  it("khóa sổ phải xác nhận, bấm hai lần chỉ gửi một lần", async () => {
    let finish: (value: unknown) => void = () => undefined;
    const request = vi.fn(async (options: CustomParams) =>
      options.method === "post" ? new Promise((resolve) => { finish = resolve; }) : { ...payroll, status: "APPROVED" });
    const calls = (method: string) => request.mock.calls.filter(([options]) => options.method === method);
    await show(request);
    fireEvent.click(await screen.findByRole("button", { name: "Lock payroll" }));
    expect(calls("post")).toHaveLength(0);
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", { name: "Lock payroll" });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(calls("post")).toHaveLength(1));
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeDisabled();
    finish({ ...payroll, status: "LOCKED" });
    await waitFor(() => expect(calls("get")).toHaveLength(2));
  });

  it("phiếu lương chỉ mở được sau khi khóa sổ, đúng phiếu của tài xế đang xem", async () => {
    const open = await show(async () => payroll);
    fireEvent.click(await screen.findByText("Driver Contract"));
    expect(await screen.findByText("The payslip can be downloaded once the payroll is locked.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Open payslip" })).not.toBeInTheDocument();
    open.unmount();

    const request = vi.fn(async (options: CustomParams) => {
      if (options.url.endsWith("/payslips")) return [{ ...payslip, id: "other", payrollItemId: "other-item" }, payslip];
      return options.url.endsWith("payments") ? [] : { ...payroll, status: "LOCKED" };
    });
    await show(request);
    fireEvent.click(await screen.findByText("Driver Contract"));
    fireEvent.click(await screen.findByRole("button", { name: "Open payslip" }));
    expect(await screen.findByText("Opened payslip")).toBeInTheDocument();
  });

  it("không có quyền thì không tải bảng lương", async () => {
    const request = vi.fn(async () => payroll);
    await show(request, { role: "DRIVER" });
    expect(await screen.findByText("Access denied")).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });

  it("mã sai dạng hoặc không có trong hệ thống là trang không tìm thấy", async () => {
    const request = vi.fn(async () => { throw new ApiHttpError({ code: "BAD_REQUEST", message: "Payroll run not found", requestId: null, statusCode: 400 }); });
    const wrong = await show(request, { url: "/payroll/abc" });
    expect(await screen.findByText("Page not found")).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
    wrong.unmount();
    await show(request);
    expect(await screen.findByText("Page not found")).toBeInTheDocument();
  });

  it("đang tải, lỗi và thử lại đều phân biệt được", async () => {
    const loading = await show(() => new Promise(() => undefined));
    expect(document.querySelector(".ant-skeleton")).not.toBeNull();
    loading.unmount();
    const request = vi.fn()
      .mockRejectedValueOnce(new ApiHttpError({ code: "SERVER_ERROR", message: "Run unavailable", requestId: "run-error", statusCode: 500 }))
      .mockResolvedValueOnce(payroll);
    await show(request);
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await heading()).toBeInTheDocument();
  });
});
