import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CustomerList } from "@/pages/customers/list";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

const CUSTOMERS = [
  { id: "c1", name: "Minh Phát", code: "MINHPHAT", contactName: "Lê Thu Hà", contactPhone: "0909 123 456", email: "ketoan@minhphat.vn", taxId: "0301234567", paymentTermsDays: 30, status: "ACTIVE", isVatExempt: false },
  { id: "c2", name: "Nhựa Đại Thành", phone: "0274 555 0190", paymentTermsDays: null, status: "inactive", isVatExempt: false },
];

const open = (options: RenderWithRefineOptions = {}) =>
  renderWithRefine(<CustomerList />, { at: { path: "/customers", url: "/customers" }, lists: { customers: CUSTOMERS }, ...options });

describe("Danh sách khách hàng", () => {
  it("mỗi khách một dòng: mã, liên hệ, mã số thuế, hạn trả và trạng thái", async () => {
    await open();

    const first = (await screen.findByRole("link", { name: "Minh Phát" })).closest("tr") as HTMLElement;
    for (const text of ["MINHPHAT", "Lê Thu Hà", "0909 123 456", "MST 0301234567", "30 ngày", "Đang hoạt động"]) {
      expect(within(first).getByText(text)).toBeInTheDocument();
    }
    // Chưa có người liên hệ thì ghi số của công ty; trạng thái không phân biệt hoa thường.
    const second = screen.getByRole("link", { name: "Nhựa Đại Thành" }).closest("tr") as HTMLElement;
    expect(within(second).getByText("0274 555 0190")).toBeInTheDocument();
    expect(within(second).getByText("Ngừng hoạt động")).toBeInTheDocument();
  });

  it("chọn tab trạng thái thì hỏi lại backend theo trạng thái đó", async () => {
    const { getList } = await open();
    await screen.findByRole("link", { name: "Minh Phát" });
    fireEvent.click(screen.getByRole("tab", { name: "Ngừng hoạt động" }));

    await waitFor(() =>
      expect(getList).toHaveBeenLastCalledWith(
        expect.objectContaining({
          filters: expect.arrayContaining([expect.objectContaining({ field: "status", value: "INACTIVE" })]),
          resource: "customers",
        }),
      ),
    );
  });

  it("người không được thêm khách thì không thấy nút thêm", async () => {
    await open({ canCreate: false });
    await screen.findByRole("link", { name: "Minh Phát" });
    expect(screen.queryByRole("button", { name: /Thêm khách hàng/ })).toBeNull();
  });
});
