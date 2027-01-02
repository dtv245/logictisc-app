/** Bảng đơn hàng: chữ, đơn vị, cảnh báo, bước tiếp theo và số lượt gọi API. */
import { Refine } from "@refinedev/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Table } from "antd";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchAiFeatures, fetchLoadsAiOverview } from "@/api/ai/ai.api";
import { ResourceActionContext } from "@/components/crud/ResourceActionContext";
import { TableDataContext } from "@/components/crud/TableDataContext";
import { loadColumns } from "@/components/loads/columns";
import { useLocalizedColumns } from "@/hooks/crud/useLocalizedColumns";
import { initializeAppI18n } from "@/locales";
import type { Load } from "@/types/loads/load.types";

vi.mock("@/hooks/auth/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "t1" } }) }));
vi.mock("@/api/ai/ai.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/ai/ai.api")>()),
  fetchAiFeatures: vi.fn(),
  fetchLoadsAiOverview: vi.fn(),
}));

const HOUR = 3_600_000;
const inHours = (hours: number) => new Date(Date.now() + hours * HOUR).toISOString();

const base: Load = {
  id: "a", number: 1024, name: "Nước giải khát", status: "OPEN", type: "LTL", source: "MANUAL",
  customerId: "c1", customerName: "Minh Phát", distance: 113.71, isHazmat: false, isInProximity: false,
  weightLbs: 8818.49, volumeCuft: 423.78, deliveryCostAmount: 6_800_000, deliveryCostCurrency: "VND",
  originAddressCity: "Dĩ An", originAddressState: "Bình Dương",
  destinationAddressCity: "Cần Thơ", destinationAddressState: "Cần Thơ",
};

const showView = vi.fn();

const LoadTable = ({ loads }: { loads: Load[] }) => (
  <TableDataContext.Provider value={loads}>
    <Table columns={useLocalizedColumns(loadColumns)} dataSource={loads} pagination={false} rowKey="id" />
  </TableDataContext.Provider>
);

const renderTable = async (loads: Load[], { canInvoice = true, locale = "vi" } = {}) => {
  const i18n = await initializeAppI18n({ locale, fallbackLocale: "en" });
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <Refine
          accessControlProvider={{ can: async ({ resource }) => ({ can: resource !== "invoices" || canInvoice }) }}
          options={{ disableTelemetry: true }}
        >
          <I18nextProvider i18n={i18n}>
            <ResourceActionContext.Provider value={{ showEdit: vi.fn(), showView }}>
              <LoadTable loads={loads} />
            </ResourceActionContext.Provider>
          </I18nextProvider>
        </Refine>
      </QueryClientProvider>
    </MemoryRouter>,
  );
};

const row = (number: number) => screen.getByRole("row", { name: new RegExp(String(number)) });

beforeEach(() => {
  showView.mockReset();
  vi.mocked(fetchAiFeatures).mockReset().mockResolvedValue({ enabled: true, dryRun: false });
  vi.mocked(fetchLoadsAiOverview).mockReset().mockResolvedValue({});
});

describe("bảng đơn hàng", () => {
  it("hiện khách, tuyến, hàng, cước, km và biển số xe trong đúng 8 cột; đổi dặm, pound, ft³ sang km, kg, m³", async () => {
    expect(loadColumns).toHaveLength(8);
    await renderTable([{ ...base, assignedTruckNumber: "51C-482.16" }]);

    const cells = within(row(1024));
    for (const text of [
      "Minh Phát", "Dĩ An, Bình Dương", "đến Cần Thơ", "4.000 kg", "12 m³",
      "Ghép xe", "Nhập tay", "183 km", "6.800.000", "Chờ xe", "51C-482.16",
    ]) expect(cells.getByText(text)).toBeInTheDocument();
  });

  it("nói rõ chỗ chưa có dữ liệu, không để trống hay hiện số 0", async () => {
    await renderTable([{
      ...base, weightLbs: null, volumeCuft: null, distance: 0, deliveryCostAmount: 0,
      originAddressCity: null, originAddressState: " ", requestedPickupDate: null,
    }]);

    const cells = within(row(1024));
    expect(cells.getByText("Thiếu kg")).toBeInTheDocument();
    expect(cells.getByText("Chưa có địa chỉ")).toBeInTheDocument();
    expect(cells.getByText("Chưa có giờ")).toBeInTheDocument();
    expect(cells.getByText("—")).toBeInTheDocument();
  });

  it("tiền không phải VND thì luôn kèm đơn vị; loại đơn lạ thì hiện nguyên văn", async () => {
    await renderTable([{ ...base, deliveryCostAmount: 1200, deliveryCostCurrency: "USD", type: "MOVING" }]);

    expect(within(row(1024)).getByText(/1\.200,00\s*US\$/u)).toBeInTheDocument();
    expect(within(row(1024)).getByText("MOVING")).toBeInTheDocument();
  });

  it("giờ giao cùng ngày chỉ ghi giờ, khác ngày thì ghi cả ngày", async () => {
    await renderTable([
      { ...base, requestedPickupDate: "2027-01-05T14:30:00", requestedDeliveryDate: "2027-01-05T19:30:00" },
      { ...base, id: "b", number: 1025, requestedPickupDate: "2027-01-05T14:30:00", requestedDeliveryDate: "2027-01-06T08:00:00" },
    ]);

    expect(within(row(1024)).getByText("05/01 14:30")).toBeInTheDocument();
    expect(within(row(1024)).getByText("giao trước 19:30")).toBeInTheDocument();
    expect(within(row(1025)).getByText("giao trước 06/01 08:00")).toBeInTheDocument();
  });

  it("mỗi đơn có đúng một bước tiếp theo, dẫn tới đúng chỗ", async () => {
    vi.mocked(fetchLoadsAiOverview).mockResolvedValue({
      b: { loadId: "b", blockingGapsCount: 2, dispatchState: "blocked_by_gap" },
    });
    await renderTable([
      { ...base, requestedPickupDate: inHours(1.4) },
      { ...base, id: "b", number: 1026, status: "DRAFT" },
      { ...base, id: "c", number: 1021, status: "IN_TRANSIT", assignedTruckId: "t9", assignedTruckNumber: "51D-117.03", pickedUpAt: inHours(-5), requestedDeliveryDate: inHours(-1) },
      { ...base, id: "d", number: 1022, status: "DELIVERED" },
      { ...base, id: "e", number: 1023, status: "CANCELLED" },
    ]);

    const step = (name: string) => screen.findByRole("link", { name });
    expect(await step("Bổ sung: đơn 1026")).toHaveAttribute("href", "/loads/show/b?tab=missing");
    expect(await step("Điều phối: đơn 1024")).toHaveAttribute("href", "/tms/dispatch?shipment=a");
    expect(await step("Theo dõi: đơn 1021")).toHaveAttribute("href", "/tms/live-tracking?truck=t9&shipment=c");
    expect(await step("Lập hóa đơn: đơn 1022")).toHaveAttribute("href", "/loads/show/d?tab=financial");
    expect(within(row(1023)).queryByRole("link", { name: /đơn 1023/ })).not.toBeInTheDocument();

    expect(within(row(1026)).getByText("Thiếu thông tin").closest(".status-tag")).toHaveClass("status-tag--warning");
    expect(within(row(1024)).getByText(/^Còn 1 giờ 2\d$/u).closest(".status-tag")).toHaveClass("status-tag--urgent");
    expect(within(row(1021)).getByText("Trễ giao 1 giờ").closest(".status-tag")).toHaveClass("status-tag--error");
  });

  it("người không được lập hóa đơn thì không thấy nút lập hóa đơn", async () => {
    await renderTable([{ ...base, status: "DELIVERED" }], { canInvoice: false });

    await waitFor(() => expect(fetchLoadsAiOverview).toHaveBeenCalled());
    expect(screen.queryByRole("link", { name: /Lập hóa đơn/ })).not.toBeInTheDocument();
  });

  it("cả trang bảng chỉ hỏi thông tin thiếu một lần; tính năng đang tắt thì không hỏi", async () => {
    await renderTable([base, { ...base, id: "b", number: 1025 }, { ...base, id: "c", number: 1026 }]);
    await waitFor(() => expect(fetchLoadsAiOverview).toHaveBeenCalledTimes(1));
    expect(vi.mocked(fetchLoadsAiOverview).mock.calls[0][0]).toEqual(["a", "b", "c"]);

    vi.mocked(fetchLoadsAiOverview).mockClear();
    vi.mocked(fetchAiFeatures).mockClear().mockResolvedValue({ enabled: false, dryRun: false });
    await renderTable([{ ...base, id: "z", number: 2000 }]);
    await waitFor(() => expect(fetchAiFeatures).toHaveBeenCalled());
    expect(fetchLoadsAiOverview).not.toHaveBeenCalled();
  });

  it("bấm số đơn thì mở ngăn xem nhanh; giữ Ctrl thì để trình duyệt mở trang đầy đủ", async () => {
    await renderTable([base]);

    const link = screen.getByRole("link", { name: "1024" });
    expect(link).toHaveAttribute("href", "/loads/show/a");
    fireEvent.click(link, { ctrlKey: true });
    expect(showView).not.toHaveBeenCalled();
    fireEvent.click(link);
    expect(showView).toHaveBeenCalledWith("a");
  });

  it("chỉ cho sắp xếp theo cột backend hỗ trợ", () => {
    expect(loadColumns.filter((column) => column.sorter).map((column) => column.key)).toEqual(["number", "status"]);
  });
});
