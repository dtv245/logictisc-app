/** Màn Lợi nhuận: ô số, ba cách nhóm, ngăn "Vì sao lỗ", phân trang, lỗi và quyền. */
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchReport } from "@/api/dashboard/dashboard.api";
import { listLoadProfitabilityPage } from "@/api/profitability/profitability.api";
import { routes } from "@/constants/routes";
import { ApiHttpError } from "@/lib/httpError";
import { ProfitabilityPage } from "@/pages/profitability/ProfitabilityPage";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";
import type { LoadFinancialSummaryDto } from "@/types/profitability/profitability.dto";

vi.mock("@/api/dashboard/dashboard.api", () => ({ fetchReport: vi.fn() }));
vi.mock("@/api/profitability/profitability.api", async (importOriginal) => ({
  ...(await importOriginal<object>()), listLoadProfitabilityPage: vi.fn(),
}));

const loadPage = vi.mocked(listLoadProfitabilityPage);
const report = vi.mocked(fetchReport);

type Costs = Record<string, number>;
const classified = (costs: Costs) => ({
  costs: Object.entries(costs).map(([category, amount]) => ({ amount, behavior: "VARIABLE", category, costId: category })),
  unallocatedTripCosts: [],
});
const total = (costs: Costs) => Object.values(costs).reduce((sum, value) => sum + value, 0);
const loadRow = (id: string, revenue: number, costs: Costs) => ({
  actualCost: total(costs), actualInvoicedRevenue: revenue, costClassification: classified(costs), currency: "VND", loadId: id, loadNumber: id, quotedRevenue: null,
}) as unknown as LoadFinancialSummaryDto;
const group = (values: object, revenue: number, costs: Costs) => ({
  costClassification: classified(costs), currency: "VND", loadCount: 1, totalCost: total(costs), totalRevenue: revenue, ...values,
});

const GOOD = loadRow("1024", 7_900_000, { DRIVER: 1_100_000, FUEL: 2_450_000, TOLL: 620_000 });
const BAD = loadRow("1022", 2_100_000, { DRIVER: 650_000, FUEL: 1_320_000, TOLL: 260_000 });
const LANES = [
  group({ destinationState: "CẦN THƠ", originState: "BÌNH DƯƠNG" }, 7_900_000, { DRIVER: 1_100_000, FUEL: 2_450_000, TOLL: 620_000 }),
  group({ destinationState: "TÂY NINH", originState: "TP.HCM" }, 2_100_000, { DRIVER: 650_000, FUEL: 1_320_000, TOLL: 260_000 }),
];
const TRUCKS = [group({ truckId: "t1", truckNumber: "51D-117.03" }, 7_900_000, { DRIVER: 1_100_000, FUEL: 2_450_000 })];
const LOADS = [{
  customerName: "Nhựa Đại Thành", destinationAddressCity: "Trảng Bàng", destinationAddressState: "Tây Ninh", id: "1022", number: 1022,
  originAddressCity: "Cát Lái", originAddressState: "TP.HCM",
}];

const open = (query = "", options: RenderWithRefineOptions = {}) =>
  renderWithRefine(<ProfitabilityPage />, {
    at: { path: routes.profitability, url: `${routes.profitability}${query}` },
    identity: { id: "u1", roles: ["ACCOUNTANT"], tenantKey: "tenant" },
    lists: { loads: LOADS },
    ...options,
  });
const rowOf = async (text: string) => (await screen.findByText(text)).closest("tr")!;

describe("ProfitabilityPage", () => {
  beforeEach(() => {
    loadPage.mockReset().mockResolvedValue({ pagination: null, rows: [GOOD, BAD] });
    report.mockReset().mockImplementation(async (name) => (name === "lanes" ? LANES : TRUCKS) as never);
  });

  it("bốn ô số cộng từ mọi tuyến, tuyến lỗ được đếm", async () => {
    await open();
    const stat = (label: string) => screen.getAllByText(label).find((node) => node.className === "stat-card__label")!.parentElement!;
    expect(await screen.findByText("1 trên 2")).toBeInTheDocument();
    expect(stat("Thu")).toHaveTextContent("10.000.000");
    expect(stat("Chi")).toHaveTextContent("6.400.000");
    expect(stat("Lãi trước chi phí chung")).toHaveTextContent("3.600.000");
  });

  it("mỗi đơn có tuyến, từng khoản chi, tỷ lệ lãi và lãi; dưới cùng là dòng cộng", async () => {
    await open();
    const row = await rowOf("1022");
    expect(await within(row).findByText("Cát Lái đến Trảng Bàng")).toBeInTheDocument();
    for (const text of ["2.100.000", "1.320.000", "260.000", "650.000", "-6%", "-130.000"]) {
      expect(within(row).getByText(text)).toBeInTheDocument();
    }
    expect(within(await rowOf("Cộng 2 đơn trong trang")).getByText("3.600.000")).toBeInTheDocument();
  });

  it("đơn chưa đủ chi phí ghi Tạm tính và khoản còn thiếu; chưa có hóa đơn thì không ghi lãi", async () => {
    loadPage.mockResolvedValue({ pagination: null, rows: [loadRow("1031", 1_000, { FUEL: 100 }), loadRow("1032", 0, { FUEL: 100 })] });
    await open();
    expect(within(await rowOf("1031")).getByText("Tạm tính: chưa có tiền tài xế")).toBeInTheDocument();
    expect(within(await rowOf("1032")).getByText("Chưa lập hóa đơn")).toBeInTheDocument();
    expect(within(await rowOf("1032")).queryByText("-100")).not.toBeInTheDocument();
  });

  it("báo cáo theo xe chỉ gọi khi mở tab; xe dẫn tới trang xe", async () => {
    await open();
    await screen.findByText("1022");
    expect(report.mock.calls.map(([name]) => name)).toEqual(["lanes"]);
    fireEvent.click(screen.getByRole("tab", { name: "Theo xe" }));
    expect(await screen.findByRole("link", { name: "51D-117.03" })).toHaveAttribute("href", "/trucks/show/t1");
    expect(report).toHaveBeenCalledWith("truckProfit", {}, expect.anything());
  });

  it("tab theo tuyến ghi tên tỉnh bình thường", async () => {
    await open("?tab=lanes");
    expect(await screen.findByText("Bình Dương đến Cần Thơ")).toBeInTheDocument();
    expect(screen.getByText("TP.HCM đến Tây Ninh")).toBeInTheDocument();
  });

  it("sang trang thì hỏi đúng trang đó, tổng số đơn lấy từ backend", async () => {
    loadPage.mockResolvedValue({
      pagination: { hasNext: true, hasPrevious: false, page: 1, size: 10, total: 21, totalPages: 3 }, rows: [GOOD, BAD],
    });
    await open();
    expect(await screen.findByText("1–10 / 21 mục")).toBeInTheDocument();
    fireEvent.click(document.querySelector(".ant-pagination-item-2")!);
    await waitFor(() => expect(loadPage.mock.lastCall?.slice(0, 3)).toEqual([2, 10, undefined]));
  });

  it("ngăn xem đơn lỗ nêu khoản chi lớn nhất, so với đơn khác và dẫn sang Điều phối", async () => {
    await open("?view=1022");
    const drawer = await screen.findByRole("dialog");
    expect(await within(drawer).findByText("Tiền dầu chiếm 63% tiền thu, đơn khác trong bảng là 31%.")).toBeInTheDocument();
    expect(await within(drawer).findByRole("link", { name: "Tìm đơn chiều về" })).toHaveAttribute(
      "href", `/tms/dispatch?${new URLSearchParams({ from: "Tây Ninh" })}`,
    );
    expect(within(drawer).getByText(/Tìm đơn lấy hàng ở Tây Ninh/)).toBeInTheDocument();
  });

  it("đơn mở từ link không nằm trong trang thì hỏi riêng đơn đó", async () => {
    loadPage.mockImplementation(async (_page, _size, loadId) => ({ pagination: null, rows: loadId ? [BAD] : [GOOD] }));
    await open("?view=1022");
    expect(await within(await screen.findByRole("dialog")).findByText(/^Lỗ 130\.000/)).toBeInTheDocument();
    expect(loadPage).toHaveBeenCalledWith(1, 1, "1022", expect.anything());
  });

  it("chưa có đơn nào thì nói rõ, không bịa số 0 thành lãi", async () => {
    loadPage.mockResolvedValue({ pagination: null, rows: [] });
    report.mockResolvedValue([] as never);
    await open();
    expect(await screen.findByText("Chưa có đơn nào để tính lãi")).toBeInTheDocument();
    expect(screen.queryByText(/trên 0/)).not.toBeInTheDocument();
  });

  it("lỗi thì có nút thử lại và tải lại được", async () => {
    loadPage.mockRejectedValueOnce(new ApiHttpError({ code: "CURRENCY_MISMATCH", message: "", requestId: "r1", statusCode: 409 }));
    await open();
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("1022")).toBeInTheDocument();
  });

  it("không có quyền thì không gọi báo cáo nào", async () => {
    await open("", { denied: ["profitability:PROFITABILITY_VIEW"] });
    expect(await screen.findByText("Bạn không có quyền xem nội dung này.")).toBeInTheDocument();
    expect(loadPage).not.toHaveBeenCalled();
    expect(report).not.toHaveBeenCalled();
  });

  it("chưa biết công ty đang chọn thì chưa hỏi số liệu", async () => {
    await open("", { identity: { id: "u1", roles: ["ACCOUNTANT"] } });
    expect(await screen.findByRole("tab", { name: /Theo đơn/ })).toBeInTheDocument();
    expect(loadPage).not.toHaveBeenCalled();
  });

  it("không xem được đơn hàng thì vẫn có bảng lãi, chỉ thiếu tuyến", async () => {
    const { getList } = await open("", { denied: ["loads:list", "loads:show"] });
    expect(within(await rowOf("1022")).getByText("-130.000")).toBeInTheDocument();
    expect(getList).not.toHaveBeenCalled();
  });
});
