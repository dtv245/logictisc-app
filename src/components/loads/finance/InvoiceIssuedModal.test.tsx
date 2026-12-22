import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { InvoiceIssuedModal } from "@/components/loads/finance/InvoiceIssuedModal";

const navigate = vi.hoisted(() => vi.fn());
vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router-dom")>()),
  useNavigate: () => navigate,
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (_: string, d?: string) => d, i18n: { language: "vi" } }) }));

const invoice = { invoiceId: "inv-1", status: "ISSUED", currency: "VND", subtotal: 2000000, tax: 160000, total: 2160000 };

describe("InvoiceIssuedModal", () => {
  it("shows the issued invoice and says plainly that no e-invoice was sent", () => {
    render(<MemoryRouter><InvoiceIssuedModal invoice={invoice} open onClose={vi.fn()} /></MemoryRouter>);
    expect(screen.getByText("Phát hành hóa đơn thành công")).toBeInTheDocument();
    expect(screen.getByText("inv-1")).toBeInTheDocument();
    expect(screen.getByText("ISSUED")).toBeInTheDocument();
    expect(screen.getByTestId("invoice-issued-einvoice-status")).toHaveTextContent("Chưa phát hành hóa đơn điện tử");
    expect(screen.queryByText(/mã tra cứu:/i)).not.toBeInTheDocument();
  });

  it("closes and goes to the invoice list", () => {
    const onClose = vi.fn();
    render(<MemoryRouter><InvoiceIssuedModal invoice={invoice} open onClose={onClose} /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Xem danh sách hóa đơn" }));
    expect(onClose).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith("/invoices");
  });

  it("renders nothing without an invoice", () => {
    render(<MemoryRouter><InvoiceIssuedModal invoice={null} open onClose={vi.fn()} /></MemoryRouter>);
    expect(screen.queryByText("Phát hành hóa đơn thành công")).not.toBeInTheDocument();
  });
});
