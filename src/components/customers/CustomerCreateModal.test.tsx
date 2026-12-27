import { waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CustomerCreateModal } from "@/components/customers/CustomerCreateModal";
import { fillField, openButton, openPopup, renderWithRefine, submitPopup } from "@/tests/fixtures/renderWithRefine";

describe("CustomerCreateModal", () => {
  it("gửi đúng CreateCustomerRequest và trả về CustomerView qua onCreated", async () => {
    const onCreated = vi.fn();
    const { create } = await renderWithRefine(<CustomerCreateModal onCreated={onCreated} trigger={openButton} />, {
      created: {
        id: "cust-001",
        name: "Global Logistics Co.",
        status: "ACTIVE",
        isVatExempt: false,
        email: "contact@globallogistics.vn",
      },
    });

    await openPopup();
    fillField(/Tên khách hàng/i, "Global Logistics Co.");
    fillField(/Email nhận hóa đơn/i, "contact@globallogistics.vn");
    submitPopup();

    await waitFor(() => {
      expect(create).toHaveBeenCalledTimes(1);
      expect(create.mock.calls[0][0].resource).toBe("customers");
      expect(create.mock.calls[0][0].variables).toMatchObject({
        name: "Global Logistics Co.",
        status: "ACTIVE",
        defaultCurrency: "VND",
        isVatExempt: false,
        email: "contact@globallogistics.vn",
      });
      expect(onCreated).toHaveBeenCalledWith(
        expect.objectContaining({ id: "cust-001", name: "Global Logistics Co." }),
      );
    });
  });
});
