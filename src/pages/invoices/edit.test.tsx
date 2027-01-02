import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoiceEdit } from "@/pages/invoices/edit";
import { fillField, renderWithRefine } from "@/tests/fixtures/renderWithRefine";

const draft = {
  id: "i1", number: 91, type: "FREIGHT", status: "DRAFT", customerId: "c1", customerName: "Minh Phát", dueDate: "2026-12-31T00:00:00Z",
  subtotalAmount: 2_000_000, subtotalCurrency: "VND", taxTotalAmount: 160_000, taxTotalCurrency: "VND", totalAmount: 2_160_000, totalCurrency: "VND",
};

const open = (record: Record<string, unknown>) =>
  renderWithRefine(<InvoiceEdit />, {
    at: { path: "/invoices/edit/:id", url: `/invoices/edit/${String(record.id)}` },
    lists: { customers: [{ id: "c1", name: "Minh Phát" }], invoices: [record] },
  });

describe("sửa hóa đơn", () => {
  it("hiện loại, ngày và số tiền theo cách viết tiếng Việt, nhận ra mức thuế cũ", async () => {
    await open(draft);
    expect(await screen.findByRole("heading", { name: "Sửa hóa đơn 91" })).toBeInTheDocument();
    expect(screen.getByText("Hóa đơn cước")).toBeInTheDocument();
    expect(screen.getByLabelText(/Hạn trả/)).toHaveValue("31/12/2026");
    expect(screen.getByLabelText(/Trước thuế/)).toHaveValue("2.000.000");
    expect(screen.getByTitle("8%")).toBeInTheDocument();
    expect(screen.getByTestId("invoice-total")).toHaveTextContent("2.160.000");
  });

  it("sửa tiền thuế thì gửi tổng mới, giữ nguyên hạn trả", async () => {
    const { update } = await open(draft);
    await screen.findByLabelText(/Tiền thuế/);
    fillField(/Tiền thuế/, "200000");
    fireEvent.click(screen.getByRole("button", { name: "Lưu hóa đơn" }));
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0][0].variables).toMatchObject({
      dueDate: "2026-12-31T00:00:00Z", status: "DRAFT", taxTotalAmount: 200_000, totalAmount: 2_200_000, totalCurrency: "VND", type: "FREIGHT",
    });
  });

  it.each([
    ["đã phát hành", { ...draft, status: "ISSUED" }],
    ["lập từ bảng cước", { ...draft, billingChainId: "b1" }],
  ])("hóa đơn %s không sửa được và nói rõ phải làm gì", async (_, record) => {
    await open(record);
    expect(await screen.findByText("Hóa đơn này không sửa trực tiếp được")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Xem hóa đơn" })).toHaveAttribute("href", "/invoices/show/i1");
    expect(screen.queryByRole("button", { name: "Lưu hóa đơn" })).not.toBeInTheDocument();
  });
});
