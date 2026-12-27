/** Màn Hóa đơn: số nợ, việc làm tiếp của từng dòng, ngăn xem và địa chỉ cũ của trang chi tiết. */
import { screen, waitFor, within } from "@testing-library/react";
import dayjs from "dayjs";
import { Route } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchReport } from "@/api/dashboard/dashboard.api";
import { routes } from "@/constants/routes";
import { ApiHttpError } from "@/lib/httpError";
import { InvoiceList } from "@/pages/invoices/list";
import { InvoiceShow } from "@/pages/invoices/show";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

vi.mock("@/api/dashboard/dashboard.api", () => ({ fetchReport: vi.fn() }));

const { list, show } = routes.resources.invoices;
const money = (value: number) => ({ availability: "AVAILABLE", unit: "VND", value });
const invoice = (id: string, number: number, status: string, values: Record<string, unknown> = {}) => ({
  customerName: "Nội thất Gia Hưng", id, number, status, subtotalAmount: 12_000_000, subtotalCurrency: "VND", taxTotalAmount: 960_000,
  taxTotalCurrency: "VND", totalAmount: 12_960_000, totalCurrency: "VND", type: "CUSTOMER", ...values,
});
const LISTS = {
  invoices: [
    invoice("draft", 91, "DRAFT"),
    invoice("part", 85, "PARTIALLY_PAID", {
      dueDate: dayjs().subtract(9, "day").format("YYYY-MM-DD"), invoicePurpose: "PRIMARY", loadId: "load-1", sentAt: "2026-11-30T05:00:00Z",
      sentToEmail: "ketoan@giahung.example",
    }),
    invoice("paid", 84, "PAID", { dueDate: "2026-10-07" }),
    invoice("rated", 80, "DRAFT", { invoicePurpose: "PRIMARY", loadId: "load-1", ratingSnapshotId: "snapshot-1" }),
  ],
  loads: [{ id: "load-1", number: 1019 }],
  payments: [
    { amountAmount: 5_000_000, amountCurrency: "VND", id: "pay-1", invoiceId: "part", recordedAt: "2026-12-10T05:00:00Z", referenceNumber: "FT26344881207", status: "COMPLETED" },
    { amountAmount: 2_000_000, amountCurrency: "VND", id: "pay-2", invoiceId: "part", recordedAt: "2026-12-20T05:00:00Z", status: "PENDING" },
  ],
};
const customs = {
  "/api/invoices/part/lines": [{ amountAmount: 12_000_000, amountCurrency: "VND", description: "Cước Dĩ An, Vũng Tàu", id: "line-1", invoiceId: "part", order: 1, quantity: 1, taxAmount: 960_000, type: "LINEHAUL" }],
};
const open = (query = "", options: RenderWithRefineOptions = {}) =>
  renderWithRefine(<InvoiceList />, { at: { path: list, url: `${list}${query}` }, customs, lists: LISTS, ...options });
const rowOf = async (number: string) => (await screen.findByRole("link", { name: number })).closest("tr")!;

describe("InvoiceList", () => {
  beforeEach(() => {
    vi.mocked(fetchReport).mockResolvedValue({
      invoiceCount: 2, invoicesWithoutDueDate: 0, outstandingTotal: money(26_320_000), overdueTotal: money(7_960_000),
    });
  });

  it("mỗi dòng có một việc làm tiếp: nháp thì sửa, còn nợ thì ghi tiền về, còn lại thì xem", async () => {
    await open();

    const part = await rowOf("85");
    expect(within(part).getByText("Thu một phần")).toBeInTheDocument();
    expect(within(part).getByText("Quá hạn 9 ngày")).toBeInTheDocument();
    expect(within(part).getByText("12.960.000")).toBeInTheDocument();
    expect(await within(part).findByRole("link", { name: "Ghi tiền về" })).toHaveAttribute("href", "/payments/create?invoiceId=part");

    const draft = await rowOf("91");
    expect(within(draft).getByText("Chưa gửi")).toBeInTheDocument();
    expect(within(draft).getByText("Chưa đặt")).toBeInTheDocument();
    expect(within(draft).getByRole("link", { name: "Sửa tiếp" })).toHaveAttribute("href", "/invoices/edit/draft");

    const paid = await rowOf("84");
    expect(within(paid).getByText("07/10/2026")).toBeInTheDocument();
    expect(within(paid).queryByText(/Quá hạn/)).not.toBeInTheDocument();
    expect(within(paid).getByRole("link", { name: "Xem" })).toBeInTheDocument();
    // Nháp lập từ bảng cước không sửa trực tiếp được.
    expect(within(await rowOf("80")).getByRole("link", { name: "Xem" })).toBeInTheDocument();
  });

  it("đầu trang ghi tổng nợ và nợ quá hạn theo báo cáo của backend", async () => {
    await open();

    expect(await screen.findByText(/26\.320\.000/)).toBeInTheDocument();
    expect(screen.getByText(/7\.960\.000/)).toBeInTheDocument();
    expect(fetchReport).toHaveBeenCalledWith("aging", expect.objectContaining({ currency: "VND" }), expect.anything());
    expect(await screen.findByRole("link", { name: /Lập hóa đơn$/ })).toHaveAttribute("href", "/invoices/create");
  });

  it("không được xem báo cáo tài chính thì không gọi báo cáo và không có ô tiền nợ", async () => {
    vi.mocked(fetchReport).mockClear();
    await open("", { denied: ["reports:FINANCIAL_VIEW"] });

    expect(await screen.findByText("Bản nháp chờ phát hành")).toBeInTheDocument();
    expect(screen.queryByText("Khách đang nợ")).not.toBeInTheDocument();
    expect(fetchReport).not.toHaveBeenCalled();
  });

  it("ngăn xem tách tiền đã thu, tiền chờ đối chiếu và số còn phải thu", async () => {
    await open("?view=part");

    const drawer = await screen.findByRole("dialog");
    expect(await within(drawer).findByText("Cước Dĩ An, Vũng Tàu")).toBeInTheDocument();
    const valueOf = (label: string) => within(drawer).getByText(label).closest(".ant-descriptions-item")!;
    expect(valueOf("Đã thu")).toHaveTextContent("5.000.000");
    expect(valueOf("Đang chờ đối chiếu")).toHaveTextContent("2.000.000");
    expect(valueOf("Còn phải thu")).toHaveTextContent("7.960.000");
    expect(within(drawer).getByText("Mã giao dịch FT26344881207")).toBeInTheDocument();
    expect(await within(drawer).findByRole("link", { name: "1019" })).toHaveAttribute("href", "/loads/show/load-1");
    expect(within(drawer).getByRole("link", { name: "Ghi nhận tiền về" })).toHaveAttribute("href", "/payments/create?invoiceId=part");
  });

  it("địa chỉ trang chi tiết cũ mở ngăn xem; bản nháp từ bảng cước chỉ sang đơn hàng để phát hành", async () => {
    await renderWithRefine(<InvoiceShow />, {
      at: { path: show, url: "/invoices/show/rated" }, customs, lists: LISTS, others: <Route element={<InvoiceList />} path={list} />,
    });

    const drawer = await screen.findByRole("dialog");
    expect(await within(drawer).findByText(/Phát hành ở trang đơn hàng/)).toBeInTheDocument();
    expect(await within(drawer).findByRole("link", { name: "Mở đơn hàng" })).toBeInTheDocument();
    expect(within(drawer).queryByRole("link", { name: "Sửa tiếp" })).not.toBeInTheDocument();
    expect(within(drawer).queryByText("Còn phải thu")).not.toBeInTheDocument();
  });

  it("phiếu thu tải lỗi thì chỉ phần đó báo, không ghi số còn phải thu sai", async () => {
    const failure = new ApiHttpError({ code: "INTERNAL_ERROR", message: "", requestId: null, statusCode: 500 });
    await open("?view=part", { failures: { "payments:list": failure } });

    const drawer = await screen.findByRole("dialog");
    expect(await within(drawer).findByRole("button", { name: "Thử lại" })).toBeInTheDocument();
    expect(within(drawer).getByText("Tổng tiền")).toBeInTheDocument();
    await waitFor(() => expect(within(drawer).queryByText("Còn phải thu")).not.toBeInTheDocument());
  });
});
