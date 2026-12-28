/** Ghi phiếu thu: chọn sẵn hóa đơn, điền số còn thu, chặn ghi quá và gửi lại đúng phiếu khi chưa rõ kết quả. */
import type { CustomParams } from "@refinedev/core";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Route } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/httpError";
import { PaymentCreate } from "@/pages/payments/create";
import { fillField, renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

const LISTS = {
  customers: [{
    addressCity: "Bến Cát", addressCountry: "Việt Nam", addressLine1: "QL13", addressState: "Bình Dương", addressZipCode: "75000", id: "c1", name: "Gia Hưng",
  }],
  invoices: [
    { customerId: "c1", customerName: "Gia Hưng", id: "i85", number: 85, status: "PARTIALLY_PAID", totalAmount: 12_960_000, totalCurrency: "VND" },
    { customerId: "c1", customerName: "Gia Hưng", id: "i91", number: 91, status: "DRAFT", totalAmount: 1_000_000, totalCurrency: "VND" },
  ],
  payments: [
    { amountAmount: 5_000_000, amountCurrency: "VND", id: "p1", invoiceId: "i85", status: "COMPLETED" },
    { amountAmount: 2_000_000, amountCurrency: "VND", id: "p2", invoiceId: "i85", status: "PENDING" },
  ],
};
const identity = { employeeId: "e1", id: "u1", roles: ["ACCOUNTANT"], tenantKey: "tenant" };
const open = (invoiceId: string, options: RenderWithRefineOptions = {}) =>
  renderWithRefine(<PaymentCreate />, {
    at: { path: "/payments/create", url: `/payments/create?invoiceId=${invoiceId}` },
    identity,
    lists: LISTS,
    others: <Route element={<p>Danh sách phiếu thu</p>} path="/payments" />,
    ...options,
  });
const saved = { id: "p9", invoiceId: "i85", status: "PENDING" };
const failure = (statusCode: number, code: string) => new ApiHttpError({ code, message: code, requestId: null, statusCode });
const amount = () => screen.getByLabelText(/Số tiền khách trả/);
const save = () => fireEvent.click(screen.getByRole("button", { name: "Ghi phiếu thu" }));

describe("ghi phiếu thu", () => {
  it("điền sẵn số còn ghi được, địa chỉ của khách và gửi phiếu đang chờ", async () => {
    const send = vi.fn<(options: CustomParams) => unknown>(() => saved);
    await open("i85", { customs: { "/api/payments": send } });
    // 12.960.000 trừ 5.000.000 đã thu và 2.000.000 đang chờ đối chiếu.
    await waitFor(() => expect(amount()).toHaveValue("5.960.000"));
    expect(await screen.findByText("Lấy từ hồ sơ khách hàng: QL13, Bến Cát, Bình Dương, 75000, Việt Nam")).toBeInTheDocument();

    fillField(/Số tiền khách trả/, "3000000");
    fillField(/Mã giao dịch ngân hàng/, "FT1");
    expect(screen.getByTestId("payment-left")).toHaveTextContent("2.960.000");
    save();
    expect(await screen.findByText("Danh sách phiếu thu")).toBeInTheDocument();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0].payload).toMatchObject({
      amountAmount: 3_000_000, amountCurrency: "VND", billingAddressCity: "Bến Cát", invoiceId: "i85", referenceNumber: "FT1", status: "PENDING",
    });
  });

  it("không cho ghi quá số còn lại", async () => {
    const send = vi.fn(() => saved);
    await open("i85", { customs: { "/api/payments": send } });
    await waitFor(() => expect(amount()).toHaveValue("5.960.000"));
    fillField(/Số tiền khách trả/, "6000000");
    save();
    expect(await screen.findByText(/chỉ còn ghi được 5\.960\.000/)).toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
  });

  it("hóa đơn chưa phát hành thì nói rõ và khóa nút ghi", async () => {
    await open("i91");
    expect(await screen.findByText("Hóa đơn 91 đang ở bước Nháp nên chưa ghi tiền được.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ghi phiếu thu" })).toBeDisabled();
  });

  it("chưa rõ kết quả thì khóa form và gửi lại đúng phiếu cũ, cùng khóa chống trùng", async () => {
    const send = vi.fn<(options: CustomParams) => unknown>()
      .mockRejectedValueOnce(failure(503, "SERVICE_UNAVAILABLE"))
      .mockResolvedValueOnce(saved);
    await open("i85", { customs: { "/api/payments": send } });
    await waitFor(() => expect(amount()).toHaveValue("5.960.000"));
    await screen.findByText(/Lấy từ hồ sơ khách hàng/);
    save();
    expect(await screen.findByText(/Chưa biết phiếu đã ghi được chưa/)).toBeInTheDocument();
    expect(amount()).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("Danh sách phiếu thu")).toBeInTheDocument();
    expect(send.mock.calls[1][0].payload).toEqual(send.mock.calls[0][0].payload);
  });

  it("máy chủ từ chối số tiền thì sửa rồi gửi lại được ngay", async () => {
    const send = vi.fn<(options: CustomParams) => unknown>()
      .mockRejectedValueOnce(failure(422, "PAYMENT_EXCEEDS_INVOICE_BALANCE"))
      .mockResolvedValueOnce(saved);
    await open("i85", { customs: { "/api/payments": send } });
    await waitFor(() => expect(amount()).toHaveValue("5.960.000"));
    await screen.findByText(/Lấy từ hồ sơ khách hàng/);
    save();
    expect(await screen.findByText("Khoản thanh toán vượt số dư hóa đơn hiện tại.")).toBeInTheDocument();
    await waitFor(() => expect(amount()).toBeEnabled());
    fillField(/Số tiền khách trả/, "1000000");
    save();
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
    expect(send.mock.calls[1][0].payload).toMatchObject({ amountAmount: 1_000_000 });
  });

  it("hồ sơ khách thiếu địa chỉ thì mở sẵn các ô để điền", async () => {
    await open("i85", { lists: { ...LISTS, customers: [{ addressCity: "Bến Cát", id: "c1", name: "Gia Hưng" }] } });
    expect(await screen.findByText(/Hồ sơ khách chưa đủ địa chỉ/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sửa địa chỉ" })).not.toBeInTheDocument();
  });
});
