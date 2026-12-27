import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import dayjs from "dayjs";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/httpError";
import { CustomerShow } from "@/pages/customers/show";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

const api = vi.hoisted(() => ({ fetchCustomerBalance: vi.fn() }));
vi.mock("@/api/customers/customers.api", () => api);

const CUSTOMER = {
  id: "c1", name: "Minh Phát", code: "MINHPHAT", status: "ACTIVE", isVatExempt: false, defaultCurrency: "VND", paymentTermsDays: 30,
  contactName: "Lê Thu Hà", contactPhone: "0909 123 456", email: "ketoan@minhphat.vn", addressLine1: "KCN Sóng Thần 1", addressCity: "Dĩ An",
};
const now = dayjs();
const LOADS = [
  { id: "l1", number: 1024, status: "IN_TRANSIT", originAddressCity: "Dĩ An", destinationAddressCity: "Cần Thơ", requestedDeliveryDate: now.toISOString(), deliveryCostAmount: 6_800_000, deliveryCostCurrency: "VND" },
  { id: "l2", number: 1019, status: "DELIVERED", originAddressCity: "Dĩ An", destinationAddressCity: "Vũng Tàu", requestedDeliveryDate: now.toISOString(), deliveredAt: now.subtract(1, "minute").toISOString(), deliveryCostAmount: 4_200_000, deliveryCostCurrency: "VND" },
];
const INVOICES = [{ id: "i1", number: 83, status: "SENT", dueDate: "2026-01-05", sentAt: "2025-12-05T03:00:00Z", totalAmount: 3_780_000, totalCurrency: "VND" }];

const open = (options: RenderWithRefineOptions = {}) =>
  renderWithRefine(<CustomerShow />, {
    at: { path: "/customers/show/:id", url: "/customers/show/c1" },
    lists: { customers: [CUSTOMER], invoices: INVOICES, loads: LOADS },
    ...options,
  });
const stat = (label: string) => screen.getByText(label).closest("li") as HTMLElement;
const plain = (element: HTMLElement) => (element.textContent ?? "").replaceAll("\u00a0", " ");

describe("Trang khách hàng", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.fetchCustomerBalance.mockResolvedValue({ currency: "VND", invoiceCount: 1, openBalance: 3_780_000 });
  });

  it("bốn ô số lấy từ đơn, hóa đơn và công nợ; nhắc hóa đơn quá hạn", async () => {
    await open();
    expect(await screen.findByRole("heading", { level: 2, name: "Minh Phát" })).toBeInTheDocument();

    await waitFor(() => expect(plain(stat("Đang nợ"))).toContain("3.780.000 ₫"));
    expect(api.fetchCustomerBalance).toHaveBeenCalledWith("c1", "VND", expect.anything());
    expect(plain(stat("Đơn trong tháng"))).toContain("2 đơn1 đơn đang chạy");
    expect(plain(stat("Đã giao, chưa phát hành hóa đơn"))).toContain("4.200.000 ₫");
    expect(plain(stat("Giao đúng hẹn 90 ngày"))).toContain("100%");
    expect(screen.getByText("Có 1 hóa đơn quá hạn trả, hạn sớm nhất 05/01/2026")).toBeInTheDocument();
    expect(screen.getByText("Dĩ An đến Vũng Tàu")).toBeInTheDocument();
  });

  it("nút tạo đơn và lập hóa đơn mang theo khách; bảng dẫn tới danh sách đã lọc", async () => {
    await open();
    expect(await screen.findByRole("link", { name: /Tạo đơn cho khách/ })).toHaveAttribute("href", "/loads/create?customerId=c1");
    expect(await screen.findByRole("link", { name: "Lập hóa đơn" })).toHaveAttribute("href", "/invoices/create?customerId=c1");
    const all = await screen.findByRole("link", { name: "Xem cả 2 đơn" });
    expect(new URL(all.getAttribute("href") ?? "", "http://x").searchParams.get("filters[0][value]")).toBe("c1");
  });

  it("người điều phối không thấy tiền nợ và hóa đơn, và không gọi các API đó", async () => {
    const { getList } = await open({ denied: ["invoices:list", "invoices:create", "reports:FINANCIAL_VIEW"] });
    await screen.findByText("Đơn trong tháng");
    await screen.findByRole("link", { name: "1024" });

    expect(screen.queryByText("Đang nợ")).toBeNull();
    expect(screen.queryByText("Đã giao, chưa phát hành hóa đơn")).toBeNull();
    expect(screen.queryByText("Hóa đơn và thanh toán")).toBeNull();
    expect(screen.queryByRole("link", { name: "Lập hóa đơn" })).toBeNull();
    expect(api.fetchCustomerBalance).not.toHaveBeenCalled();
    expect(getList.mock.calls.some(([{ resource }]) => resource === "invoices")).toBe(false);
  });

  it("công nợ lỗi thì chỉ ô đó báo và thử lại được", async () => {
    api.fetchCustomerBalance.mockRejectedValueOnce(
      new ApiHttpError({ code: "CURRENCY_MISMATCH", message: "", requestId: null, statusCode: 400 }),
    );
    await open();
    await screen.findByText("Đang nợ");
    const retry = await within(stat("Đang nợ")).findByRole("button", { name: "Thử lại" });
    expect(await screen.findByRole("link", { name: "1024" })).toBeInTheDocument();

    fireEvent.click(retry);
    await waitFor(() => expect(plain(stat("Đang nợ"))).toContain("3.780.000 ₫"));
  });

  it("khách không có đơn, hóa đơn: ghi rõ chưa có, không bịa tỷ lệ", async () => {
    await open({ lists: { customers: [CUSTOMER] } });
    expect(await screen.findByText("Tháng này chưa có đơn nào.")).toBeInTheDocument();
    expect(await screen.findByText("Chưa có hóa đơn nào.")).toBeInTheDocument();
    expect(plain(stat("Giao đúng hẹn 90 ngày"))).toContain("—Chưa có đơn giao xong có hẹn giờ");
    expect(screen.queryByText("Địa điểm hay dùng")).toBeNull();
  });

  it("bị từ chối quyền xem khách thì hiện màn không có quyền", async () => {
    await open({ failures: { "customers:show": new ApiHttpError({ code: "FORBIDDEN", message: "", requestId: null, statusCode: 403 }) } });
    expect(await screen.findByText("Không có quyền truy cập")).toBeInTheDocument();
  });
});
