/** Màn Thanh toán: phiếu đã ghi, ngăn xem, hủy phiếu và tuổi nợ. */
import type { CustomParams } from "@refinedev/core";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { Route } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchReport } from "@/api/dashboard/dashboard.api";
import { routes } from "@/constants/routes";
import { ApiHttpError } from "@/lib/httpError";
import { PaymentList } from "@/pages/payments/list";
import { PaymentShow } from "@/pages/payments/show";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

vi.mock("@/api/dashboard/dashboard.api", () => ({ fetchReport: vi.fn() }));

const { list, show } = routes.resources.payments;
const metric = (value: number) => ({ availability: "AVAILABLE", unit: "VND", value });
const payment = (id: string, status: string, values: Record<string, unknown> = {}) => ({
  amountAmount: 5_000_000, amountCurrency: "VND", id, invoiceId: "i85", invoiceNumber: 85, recordedAt: "2026-12-10T05:00:00Z", status, ...values,
});
const LISTS = {
  invoices: [{ customerName: "Nội thất Gia Hưng", id: "i85", number: 85 }],
  payments: [
    payment("done", "COMPLETED", { referenceNumber: "FT26344881207" }),
    payment("wait", "PENDING", { amountAmount: 2_000_000, description: "Thu tiền mặt tại kho" }),
  ],
};
const identity = { employeeId: "e1", id: "u1", roles: ["ACCOUNTANT"], tenantKey: "tenant" };
const open = (query = "", options: RenderWithRefineOptions = {}) =>
  renderWithRefine(<PaymentList />, { at: { path: list, url: `${list}${query}` }, identity, lists: LISTS, ...options });

describe("PaymentList", () => {
  beforeEach(() => {
    vi.mocked(fetchReport).mockResolvedValue({
      buckets: [{ amount: metric(18_360_000), id: "current", invoiceCount: 1 }, { amount: metric(7_960_000), id: "days1To30", invoiceCount: 1 }],
      invoiceCount: 2, outstandingTotal: metric(26_320_000),
    });
  });

  it("mỗi phiếu có khách, hóa đơn, số tiền và bước đối chiếu; tiền mặt thì hiện diễn giải", async () => {
    await open();
    const done = (await screen.findByText("FT26344881207")).closest("tr")!;
    expect(await within(done).findByText("Nội thất Gia Hưng")).toBeInTheDocument();
    expect(within(done).getByRole("link", { name: "85" })).toHaveAttribute("href", "/invoices/show/i85");
    expect(within(done).getByText("5.000.000")).toBeInTheDocument();
    expect(within(done).getByText("Đã đối chiếu")).toBeInTheDocument();

    const wait = screen.getByText("Thu tiền mặt tại kho").closest("tr")!;
    expect(within(wait).getByText("Chờ đối chiếu")).toBeInTheDocument();
  });

  it("tuổi nợ chia theo khoảng quá hạn và có tổng", async () => {
    await open();
    const card = (await screen.findByText("Tuổi nợ của khách")).closest<HTMLElement>(".ant-card")!;
    expect(await within(card).findByText("18.360.000")).toBeInTheDocument();
    expect(within(card).getByText("7.960.000")).toBeInTheDocument();
    expect(within(card).getByText("26.320.000")).toBeInTheDocument();
  });

  it("tuổi nợ lỗi thì danh sách phiếu vẫn dùng được và có nút thử lại", async () => {
    vi.mocked(fetchReport).mockRejectedValue(new ApiHttpError({ code: "INTERNAL_ERROR", message: "x", requestId: null, statusCode: 500 }));
    await open();
    const card = (await screen.findByText("Tuổi nợ của khách")).closest<HTMLElement>(".ant-card")!;
    expect(await within(card).findByRole("button", { name: "Thử lại" })).toBeInTheDocument();
    expect(await screen.findByText("FT26344881207")).toBeInTheDocument();
  });

  it("không được xem báo cáo tài chính thì không có bảng tuổi nợ", async () => {
    await open("", { denied: ["reports:FINANCIAL_VIEW"] });
    await screen.findByText("FT26344881207");
    expect(screen.queryByText("Tuổi nợ của khách")).not.toBeInTheDocument();
  });

  it("hủy phiếu đang chờ phải có lý do", async () => {
    const cancel = vi.fn<(options: CustomParams) => unknown>(() => payment("wait", "CANCELLED"));
    await open("?view=wait", { customs: { "/api/payments/wait/cancel": cancel } });
    const drawer = await screen.findByRole("dialog");
    fireEvent.click(await within(drawer).findByRole("button", { name: "Hủy phiếu" }));
    const reason = await screen.findByLabelText("Lý do hủy");
    const confirm = () => fireEvent.click(within(reason.closest<HTMLElement>(".ant-modal")!).getByRole("button", { name: "Hủy phiếu" }));
    confirm();
    expect(await screen.findByText("Nhập lý do hủy.")).toBeInTheDocument();
    fireEvent.change(reason, { target: { value: "Ghi nhầm hóa đơn" } });
    confirm();
    await waitFor(() => expect(cancel).toHaveBeenCalledTimes(1));
    expect(cancel.mock.calls[0][0]).toMatchObject({ method: "post", query: { reason: "Ghi nhầm hóa đơn" } });
  });

  it("phiếu đã đối chiếu không có nút hủy hay sửa", async () => {
    await open("?view=done");
    const drawer = await screen.findByRole("dialog");
    expect(await within(drawer).findByRole("link", { name: "Mở hóa đơn" })).toHaveAttribute("href", "/invoices/show/i85");
    expect(within(drawer).queryByRole("button", { name: "Hủy phiếu" })).not.toBeInTheDocument();
    expect(within(drawer).queryByRole("link", { name: "Sửa ghi chú" })).not.toBeInTheDocument();
  });

  it("địa chỉ cũ của trang chi tiết mở ngăn xem của phiếu đó", async () => {
    await renderWithRefine(<PaymentShow />, {
      at: { path: show, url: "/payments/show/done" }, identity, lists: LISTS, others: <Route element={<PaymentList />} path={list} />,
    });
    expect(await screen.findByRole("dialog")).toHaveTextContent("FT26344881207");
  });
});
