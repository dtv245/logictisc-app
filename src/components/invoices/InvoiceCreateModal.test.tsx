import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { InvoiceCreateModal } from "@/components/invoices/InvoiceCreateModal";
import { fillField, openButton, openPopup, renderWithRefine, submitPopup } from "@/tests/fixtures/renderWithRefine";

const lists = { customers: [{ id: "cust-001", name: "Acme Corp" }] };

describe("InvoiceCreateModal", () => {
  it("tự động tính totalAmount bằng Decimal và đồng bộ 3 trường currency", async () => {
    const onCreated = vi.fn();
    const { create } = await renderWithRefine(<InvoiceCreateModal onCreated={onCreated} trigger={openButton} />, {
      lists,
      created: {
        id: "inv-001",
        number: 5001,
        type: "CUSTOMER",
        status: "draft",
        subtotalAmount: 100.1,
        subtotalCurrency: "USD",
        taxTotalAmount: 20.2,
        taxTotalCurrency: "USD",
        totalAmount: 120.3,
        totalCurrency: "USD",
      },
    });

    await openPopup();

    // BUG-02: không cho chọn trạng thái lúc tạo (không có "Đã thanh toán")
    expect(screen.queryByLabelText(/Trạng thái hóa đơn/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Đã thanh toán/i)).not.toBeInTheDocument();

    fillField(/Tiền trước thuế/i, "100.10");
    fillField(/Tiền thuế/i, "20.20");
    submitPopup();

    await waitFor(() => {
      expect(create).toHaveBeenCalledTimes(1);
      expect(create.mock.calls[0][0].resource).toBe("invoices");
      expect(create.mock.calls[0][0].variables).toMatchObject({
        type: "CUSTOMER",
        status: "draft",
        taxBehavior: "EXCLUSIVE",
        subtotalAmount: 100.1,
        subtotalCurrency: "USD",
        taxTotalAmount: 20.2,
        taxTotalCurrency: "USD",
        totalAmount: 120.3,
        totalCurrency: "USD",
      });
      expect(onCreated).toHaveBeenCalledWith(expect.objectContaining({ id: "inv-001", number: 5001 }));
    });
  });

  it("đổi tiền tệ thì thuế và tổng đi theo, tổng vẫn bằng tạm tính + thuế", async () => {
    const { create } = await renderWithRefine(<InvoiceCreateModal trigger={openButton} />, { lists });

    await openPopup();
    fireEvent.mouseDown(screen.getByLabelText(/Đơn vị tiền tệ/i));
    fireEvent.click(await screen.findByTitle("VND (₫)"));
    fillField(/Tiền trước thuế/i, "1500000");
    fillField(/Tiền thuế/i, "150000");
    submitPopup();

    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create.mock.calls[0][0].variables).toMatchObject({
      status: "draft",
      subtotalAmount: 1500000,
      subtotalCurrency: "VND",
      taxTotalAmount: 150000,
      taxTotalCurrency: "VND",
      totalAmount: 1650000,
      totalCurrency: "VND",
    });
  });
});
