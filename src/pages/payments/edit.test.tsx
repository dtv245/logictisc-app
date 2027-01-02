import type { CustomParams } from "@refinedev/core";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Route } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { PaymentEdit } from "@/pages/payments/edit";
import { fillField, renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

const payment = { amountAmount: 2_000_000, amountCurrency: "VND", description: "Thu tiền mặt", id: "p1", invoiceId: "i85", invoiceNumber: 85, status: "PENDING" };
const open = (values: Record<string, unknown>, customs?: RenderWithRefineOptions["customs"]) =>
  renderWithRefine(<PaymentEdit />, {
    at: { path: "/payments/edit/:id", url: "/payments/edit/p1" },
    customs,
    identity: { employeeId: "e1", id: "u1", roles: ["ACCOUNTANT"], tenantKey: "tenant" },
    lists: { payments: [{ ...payment, ...values }] },
    others: <Route element={<p>Ngăn xem phiếu</p>} path="/payments/show/:id" />,
  });

describe("sửa ghi chú phiếu thu", () => {
  it("chỉ gửi mã giao dịch và diễn giải; ô xóa trắng thì gửi null", async () => {
    const send = vi.fn<(options: CustomParams) => unknown>(() => payment);
    await open({}, { "/api/payments/p1": send });
    expect(await screen.findByLabelText("Diễn giải")).toHaveValue("Thu tiền mặt");
    fillField(/Mã giao dịch ngân hàng/, " FT9 ");
    fillField(/Diễn giải/, "");
    fireEvent.click(screen.getByRole("button", { name: "Lưu ghi chú" }));
    expect(await screen.findByText("Ngăn xem phiếu")).toBeInTheDocument();
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(send.mock.calls[0][0]).toMatchObject({ method: "put" });
    expect(send.mock.calls[0][0].payload).toEqual({ description: null, referenceNumber: "FT9" });
  });

  it("phiếu đã đối chiếu thì không có form", async () => {
    await open({ status: "COMPLETED" });
    expect(await screen.findByText("Phiếu này không sửa được nữa")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Lưu ghi chú" })).not.toBeInTheDocument();
  });
});
