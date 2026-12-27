import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TruckQuickView } from "@/components/trucks/TruckQuickView";
import { ApiHttpError } from "@/lib/httpError";
import { TruckShow } from "@/pages/trucks/show";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

vi.mock("@/components/trucks/TruckMap", () => ({ TruckMap: () => <div data-testid="truck-map" /> }));

const TRUCK = {
  id: "t1", number: "51C-290.45", licensePlate: "51C-290.45", type: "BOX_TRUCK", status: "OUT_OF_SERVICE", make: "Hino", model: "FG", year: 2017,
  vehicleCapacity: 10_000, vin: "RLHFG8JM7H1002904", mainDriverId: "d1", mainDriverName: "Phạm Văn Dũng", secondaryDriverName: null,
  isHazmatPlacarded: false, adrEquipmentIsAdrCertified: false,
};
const PAPERS = [
  { id: "p1", fileName: "bh.pdf", description: "Bảo hiểm trách nhiệm dân sự", type: "insurance", expiryDate: "2027-07-15", expiryStatus: "VALID" },
  { id: "p2", fileName: "dk.pdf", description: "Đăng kiểm", type: "inspection", expiryDate: "2026-12-20", expiryStatus: "EXPIRED" },
];

const open = (options: RenderWithRefineOptions = {}) =>
  renderWithRefine(<TruckShow />, {
    at: { path: "/trucks/show/:id", url: "/trucks/show/t1" },
    lists: { documents: PAPERS, trips: [], trucks: [TRUCK] },
    ...options,
  });
const forbidden = new ApiHttpError({ code: "FORBIDDEN", message: "", requestId: "r", statusCode: 403 });
const broken = new ApiHttpError({ code: "INTERNAL_ERROR", message: "", requestId: "r", statusCode: 500 });

describe("Hồ sơ xe", () => {
  it("nói vì sao xe không chạy được, rồi tới thông tin xe và giấy tờ", async () => {
    await open();

    expect(await screen.findByRole("heading", { name: "51C-290.45" })).toBeInTheDocument();
    expect(screen.getByText("Xe đang ngừng chạy")).toBeInTheDocument();
    expect(await screen.findByText("Đăng kiểm hết hạn 20/12/2026")).toBeInTheDocument();
    expect(screen.getByText("Thùng kín 10 tấn")).toBeInTheDocument();
    expect(screen.getByText("RLHFG8JM7H1002904")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Phạm Văn Dũng" })).toHaveAttribute("href", "/drivers/show/d1");
    // Giấy sắp hết hạn đứng trước.
    expect([...document.querySelectorAll(".truck-paper")].map((item) => item.textContent)).toEqual([
      "Đăng kiểmHết hạn 20/12/2026Quá hạn",
      "Bảo hiểm trách nhiệm dân sựHết hạn 15/07/2027Còn hạn",
    ]);
  });

  it("không có nút nào chỉ hiện thông báo", async () => {
    await open();
    await screen.findByRole("heading", { name: "51C-290.45" });
    expect(screen.queryByText("Lịch sử đăng kiểm")).toBeNull();
    expect(screen.queryByText("Vô hiệu hóa xe")).toBeNull();
    expect(await screen.findByRole("link", { name: /Sửa xe/ })).toHaveAttribute("href", "/trucks/edit/t1");
  });

  it("người không được xem chuyến và tài liệu thì không thấy các phần đó", async () => {
    await open({ denied: ["trips:list", "documents:list", "trucks:edit"] });
    await screen.findByRole("heading", { name: "51C-290.45" });
    expect(screen.queryByText("Chuyến hiện tại")).toBeNull();
    expect(screen.queryByText("Giấy tờ")).toBeNull();
    expect(screen.queryByRole("link", { name: /Sửa xe/ })).toBeNull();
  });

  it("không có quyền xem xe thì nói rõ, lỗi máy chủ thì cho thử lại", async () => {
    const { unmount } = await open({ failures: { "trucks:show": forbidden } });
    expect(await screen.findByRole("heading", { level: 3, name: /không có quyền/i })).toBeInTheDocument();
    unmount();

    await open({ failures: { "trucks:show": broken } });
    expect(await screen.findByRole("button", { name: "Thử lại" })).toBeInTheDocument();
  });

  it("lỗi đọc giấy tờ chỉ báo ở phần giấy tờ", async () => {
    await open({ failures: { "documents:list": broken } });
    expect(await screen.findByText("Chưa tải được giấy tờ.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "51C-290.45" })).toBeInTheDocument();
  });
});

describe("Ngăn xem nhanh xe", () => {
  it("có lối sang hồ sơ và form sửa, đóng thì báo cho danh sách", async () => {
    const onClose = vi.fn();
    await renderWithRefine(<TruckQuickView id="t1" onClose={onClose} />, { lists: { trucks: [TRUCK] } });

    const drawer = await screen.findByRole("dialog");
    expect(await within(drawer).findByRole("link", { name: "Mở hồ sơ xe" })).toHaveAttribute("href", "/trucks/show/t1");
    expect(within(drawer).getByRole("link", { name: /Sửa xe/ })).toHaveAttribute("href", "/trucks/edit/t1");
    expect(within(drawer).getByTestId("truck-map")).toBeInTheDocument();
    fireEvent.click(within(drawer).getByRole("button", { name: /close|đóng/i }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });
});
