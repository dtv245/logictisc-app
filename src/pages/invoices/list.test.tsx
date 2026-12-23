import { fireEvent, screen } from "@testing-library/react";
import { useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { InvoiceList } from "@/pages/invoices/list";
import { renderWithRefine } from "@/tests/fixtures/renderWithRefine";

const CurrentPath = () => <output data-testid="path">{useLocation().pathname}</output>;

describe("InvoiceList", () => {
  it("nút Sửa mở trang sửa có form riêng, không mở popup nhập ID và mã thô", async () => {
    await renderWithRefine(<><InvoiceList /><CurrentPath /></>, {
      lists: {
        invoices: [{ id: "inv-1", number: 5001, type: "CUSTOMER", status: "DRAFT", totalAmount: 100, totalCurrency: "VND" }],
      },
    });

    fireEvent.click(await screen.findByRole("button", { name: "Sửa 5001" }));
    expect(screen.getByTestId("path")).toHaveTextContent("/invoices/edit/inv-1");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
