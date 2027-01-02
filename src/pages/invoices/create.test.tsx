import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoiceCreate } from "@/pages/invoices/create";
import { fillField, renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

const customer = { id: "c1", name: "Minh Phát", paymentTermsDays: 30 };
const load = (id: string, number: number, values: Record<string, unknown> = {}) => ({
  id, number, customerId: "c1", status: "DELIVERED", deliveryCostAmount: 3_500_000, deliveryCostCurrency: "VND",
  originAddressCity: "Dĩ An", destinationAddressCity: "Mỹ Tho", deliveredAt: "2026-12-19T03:00:00Z", ...values,
});

const open = (options: RenderWithRefineOptions = {}, query = "?customerId=c1") =>
  renderWithRefine(<InvoiceCreate />, { at: { path: "/invoices/create", url: `/invoices/create${query}` }, ...options });

const save = () => fireEvent.click(screen.getByRole("button", { name: "Lưu nháp" }));

describe("lập hóa đơn", () => {
  it("chọn đơn đã giao thì điền cước, tính thuế 8% và lưu thành bản nháp của khách đó", async () => {
    const { create } = await open({
      denied: ["documents:list"],
      lists: {
        customers: [customer],
        invoices: [{ id: "i1", loadId: "l3", number: 80, status: "ISSUED" }],
        loads: [load("l1", 1012), load("l2", 1024, { status: "OPEN" }), load("l3", 990)],
      },
    });

    fireEvent.click(await screen.findByRole("radio", { name: "Chọn đơn 1012" }));
    // Đơn chưa giao và đơn đã có hóa đơn phát hành không nằm trong danh sách.
    expect(screen.queryByRole("link", { name: "1024" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "990" })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Trước thuế/)).toHaveValue("3.500.000");
    expect(screen.getByLabelText(/Tiền thuế/)).toHaveValue("280.000");
    expect(screen.getByTestId("invoice-total")).toHaveTextContent("3.780.000");
    // BUG-02: không cho chọn trạng thái lúc tạo.
    expect(screen.queryByLabelText(/Trạng thái/)).not.toBeInTheDocument();

    save();
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create.mock.calls[0][0].resource).toBe("invoices");
    const { variables } = create.mock.calls[0][0];
    expect(variables).toMatchObject({
      customerId: "c1", loadId: "l1", status: "DRAFT", taxBehavior: "EXCLUSIVE", type: "CUSTOMER",
      subtotalAmount: 3_500_000, subtotalCurrency: "VND", taxTotalAmount: 280_000, taxTotalCurrency: "VND",
      totalAmount: 3_780_000, totalCurrency: "VND",
    });
    expect(variables).not.toHaveProperty("taxRate");
  });

  it("đơn thiếu POD không chọn được và có đường mở đơn để bổ sung", async () => {
    await open({ lists: { customers: [customer], loads: [load("l1", 1019)] } });
    expect(await screen.findByText("Đơn 1019 chưa chọn được vì chưa có POD.")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Chọn đơn 1019" })).toBeDisabled();
    expect(screen.getByRole("link", { name: "Mở đơn 1019" })).toHaveAttribute("href", "/loads/show/l1");
    fireEvent.click(screen.getByText("Dĩ An đến Mỹ Tho"));
    expect(screen.getByLabelText(/Trước thuế/)).toHaveValue("");
  });

  it("đơn đã có bản nháp thì báo số nháp để không lập trùng", async () => {
    await open({
      denied: ["documents:list"],
      lists: { customers: [customer], invoices: [{ id: "i9", loadId: "l1", number: 91, status: "DRAFT" }], loads: [load("l1", 1012)] },
    });
    expect(await screen.findByRole("link", { name: "Đã có nháp 91" })).toHaveAttribute("href", "/invoices/show/i9");
  });

  it("tự nhập bằng USD: cộng theo số lẻ và gửi một loại tiền cho cả ba số", async () => {
    const { create } = await open({ lists: { customers: [customer] } }, "");
    expect(await screen.findByText("Chọn khách hàng để xem các đơn đã giao.")).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole("combobox", { name: /Khách hàng/ }));
    fireEvent.click(await screen.findByTitle("Minh Phát"));
    fireEvent.mouseDown(screen.getByRole("combobox", { name: /Loại tiền/ }));
    fireEvent.click(await screen.findByTitle("USD ($)"));
    fillField(/Trước thuế/, "100,10");
    fillField(/Tiền thuế/, "20,20");
    save();
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create.mock.calls[0][0].variables).toMatchObject({
      customerId: "c1", status: "DRAFT", subtotalAmount: 100.1, subtotalCurrency: "USD", taxTotalAmount: 20.2, taxTotalCurrency: "USD",
      totalAmount: 120.3, totalCurrency: "USD",
    });
  });

  it("sửa tiền trước thuế thì thuế tính lại; đã tự nhập tiền thuế thì giữ nguyên", async () => {
    await open({}, "");
    fillField(/Trước thuế/, "1500000");
    expect(screen.getByLabelText(/Tiền thuế/)).toHaveValue("120.000");
    fillField(/Tiền thuế/, "150000");
    fillField(/Trước thuế/, "2000000");
    expect(screen.getByLabelText(/Tiền thuế/)).toHaveValue("150.000");
    expect(screen.getByTestId("invoice-total")).toHaveTextContent("2.150.000");
    expect(screen.queryByText(/Mức 8% áp dụng/)).not.toBeInTheDocument();
  });

  it("không đọc được đơn thì vẫn nhập tay được, có nút thử lại", async () => {
    const { getList } = await open({ failures: { "loads:list": new Error("hỏng") }, lists: { customers: [customer] } });
    const card = (await screen.findByText("Đơn đã giao, chưa vào hóa đơn")).closest<HTMLElement>(".ant-card")!;
    const before = getList.mock.calls.length;
    fireEvent.click(await within(card).findByRole("button", { name: "Thử lại" }));
    await waitFor(() => expect(getList.mock.calls.length).toBeGreaterThan(before));
    expect(screen.getByRole("button", { name: "Lưu nháp" })).toBeEnabled();
  });

  it("L-03: nhấn Enter trong ô hạn trả không gửi luôn hóa đơn", async () => {
    const { create } = await open({ lists: { customers: [customer], loads: [] } });
    const dueDate = await screen.findByLabelText(/Hạn trả/);
    fireEvent.mouseDown(dueDate);
    fireEvent.change(dueDate, { target: { value: "31/12/2026" } });
    const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    dueDate.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    expect(dueDate).toHaveValue("31/12/2026");
    expect(create).not.toHaveBeenCalled();
  });

  it("L-04: không cho lưu hóa đơn trống (thiếu khách, tiền để trống hoặc <= 0, tổng âm)", async () => {
    const { create } = await open({ lists: { customers: [customer], loads: [] } }, "");
    expect(await screen.findByLabelText(/Trước thuế/)).toHaveValue("");
    expect(screen.getByLabelText(/Tiền thuế/)).toHaveValue("");

    save();
    expect(await screen.findByText(/Chọn khách hàng/)).toBeInTheDocument();
    expect(await screen.findByText(/Nhập tiền trước thuế/)).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();

    fillField(/Trước thuế/, "0");
    save();
    expect(await screen.findByText(/lớn hơn 0/i)).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();

    fillField(/Trước thuế/, "100000");
    fillField(/Tiền thuế/, "-200000");
    save();
    expect(await screen.findByText(/không được âm/i)).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });
});
