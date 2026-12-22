import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PaymentCreateModal } from "@/components/payments/PaymentCreateModal";
import { openButton, openPopup, renderWithRefine } from "@/tests/fixtures/renderWithRefine";

describe("PaymentCreateModal", () => {
  it("hiển thị phần giao dịch và địa chỉ thanh toán của CreatePaymentRequest", async () => {
    await renderWithRefine(<PaymentCreateModal trigger={openButton} />, {
      lists: { invoices: [{ id: "inv-001", number: 202601 }], customers: [{ id: "cust-001", name: "Acme Corp" }] },
    });

    await openPopup();
    await waitFor(() => {
      expect(screen.getByText("Thông tin giao dịch thanh toán")).toBeInTheDocument();
      expect(screen.getByText("Địa chỉ thanh toán (Billing Address)")).toBeInTheDocument();
    });
  });
});
