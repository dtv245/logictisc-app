/** Màn Tài liệu: tên hồ sơ gốc, ngăn xem, POD không xóa được và địa chỉ cũ của trang chi tiết. */
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { Route } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { routes } from "@/constants/routes";
import { ApiHttpError } from "@/lib/httpError";
import { DocumentList } from "@/pages/documents/list";
import { DocumentShow } from "@/pages/documents/show";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

const { list, show } = routes.resources.documents;
const file = (id: string, fileName: string, type: string, values: Record<string, unknown>) => ({
  contentType: "application/pdf", fileName, fileSizeBytes: 245_760, id, originalFileName: fileName, ownerType: "load", status: "active",
  type, uploadedByName: "Lê Thị Lan", ...values,
});
const LISTS = {
  documents: [
    file("pod", "POD 1024.pdf", "proof_of_delivery", { loadId: "load-1", recipientName: "Vũ Thị Hạnh" }),
    file("paper", "Đăng kiểm.pdf", "inspection", { expiryDate: "2026-12-20", expiryStatus: "EXPIRED", ownerType: "truck", truckId: "truck-1" }),
    file("licence", "Bằng lái.pdf", "driver_license", { employeeId: "driver-1", ownerType: "employee" }),
  ],
  drivers: [{ firstName: "Nguyễn Văn", id: "driver-1", lastName: "An" }],
  loads: [{ id: "load-1", number: 1024 }],
  trucks: [{ id: "truck-1", licensePlate: "51C-290.45", number: "XE-06" }],
};
const open = (query = "", options: RenderWithRefineOptions = {}) =>
  renderWithRefine(<DocumentList />, { at: { path: list, url: `${list}${query}` }, lists: LISTS, ...options });

describe("DocumentList", () => {
  it("cột Thuộc về ghi số đơn, biển số, tên tài xế và mở đúng hồ sơ", async () => {
    await open();

    expect(await screen.findByRole("link", { name: "1024" })).toHaveAttribute("href", "/loads/show/load-1");
    expect(await screen.findByRole("link", { name: "51C-290.45" })).toHaveAttribute("href", "/trucks/show/truck-1");
    expect(await screen.findByRole("link", { name: "Nguyễn Văn An" })).toHaveAttribute("href", "/drivers/show/driver-1?tab=papers");
    expect(screen.getByText("POD, 240 KB")).toBeInTheDocument();
    expect(screen.getByText("Quá hạn")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Tải/ })).not.toBeInTheDocument();
  });

  it("không được xem tài xế thì chỉ ghi loại hồ sơ, không có link", async () => {
    await open("", { denied: ["drivers:show"] });

    expect(await screen.findByText("Tài xế", { selector: "td" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Nguyễn Văn An" })).not.toBeInTheDocument();
  });

  it("bấm tên tệp thì mở ngăn xem; POD không có nút Xóa", async () => {
    await open();
    fireEvent.click(await screen.findByRole("link", { name: "POD 1024.pdf" }));

    const drawer = await screen.findByRole("dialog");
    expect(await within(drawer).findByText("Vũ Thị Hạnh")).toBeInTheDocument();
    expect(within(drawer).getByText(/không xóa được trong app/)).toBeInTheDocument();
    expect(within(drawer).queryByRole("button", { name: "Xóa" })).not.toBeInTheDocument();
    expect(within(drawer).getByRole("link", { name: "Mở đơn hàng" })).toHaveAttribute("href", "/loads/show/load-1");
  });

  it("địa chỉ trang chi tiết cũ mở danh sách kèm ngăn xem, giấy tờ xe xóa được", async () => {
    await renderWithRefine(<DocumentShow />, {
      at: { path: show, url: "/documents/show/paper" },
      lists: LISTS,
      others: <Route element={<DocumentList />} path={list} />,
    });

    const drawer = await screen.findByRole("dialog");
    expect(await within(drawer).findByRole("button", { name: "Xóa" })).toBeInTheDocument();
    expect(within(drawer).getByRole("link", { name: "Mở hồ sơ xe" })).toHaveAttribute("href", "/trucks/show/truck-1");
  });

  it("đổi tab thì lọc theo đúng loại backend lưu", async () => {
    const { getList } = await open();
    fireEvent.click(await screen.findByRole("tab", { name: "Giấy vận tải" }));

    await waitFor(() => expect(getList).toHaveBeenLastCalledWith(
      expect.objectContaining({ filters: [{ field: "type", operator: "eq", value: "BILL_OF_LADING" }], resource: "documents" })));
  });

  it("tải lỗi thì có nút thử lại", async () => {
    const failure = new ApiHttpError({ code: "INTERNAL_ERROR", message: "", requestId: null, statusCode: 500 });
    await open("", { failures: { "documents:list": failure } });

    expect(await screen.findByRole("button", { name: "Thử lại" })).toBeInTheDocument();
  });
});
