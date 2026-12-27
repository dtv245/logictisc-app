/** Ngăn xem nhanh của đơn: nội dung theo tình trạng, đúng một nút chính, và tôn trọng quyền. */
import { Refine, type BaseRecord, type DataProvider } from "@refinedev/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchAiFeatures, fetchLoadsAiOverview } from "@/api/ai/ai.api";
import { LoadQuickView } from "@/components/loads/LoadQuickView";
import { ApiHttpError } from "@/lib/httpError";
import { initializeAppI18n } from "@/locales";
import type { Load } from "@/types/loads/load.types";

vi.mock("@/hooks/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "t1" } }) }));
vi.mock("@/components/map/TmsFlowMap", () => ({ TmsFlowMap: () => <div data-testid="route-map" /> }));
vi.mock("@/hooks/tms-flow/useShipmentRoute", () => ({ useShipmentRoute: () => ({ routeCoordinates: [] }) }));
vi.mock("@/api/ai/ai.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/ai/ai.api")>()),
  fetchAiFeatures: vi.fn(),
  fetchLoadsAiOverview: vi.fn(),
}));

const inHours = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();

const base: Load = {
  id: "a", number: 1024, name: "Nước giải khát", status: "OPEN", type: "LTL", source: "MANUAL",
  customerId: "c1", customerName: "Minh Phát", distance: 113.71, isHazmat: false, isInProximity: false,
  weightLbs: 8818.49, volumeCuft: 423.78, deliveryCostAmount: 6_800_000, deliveryCostCurrency: "VND",
  assignedDispatcherName: "Lê Thị Lan", externalBrokerReference: "PO-7781",
  originAddressLine1: "KCN Sóng Thần 1", originAddressCity: "Dĩ An", originAddressState: "Bình Dương", originAddressZipCode: "750000", originAddressCountry: "VN",
  originLocationLatitude: 10.9, originLocationLongitude: 106.7,
  destinationAddressLine1: "Kho Cái Răng", destinationAddressCity: "Cần Thơ", destinationAddressState: "Cần Thơ", destinationAddressZipCode: "900000", destinationAddressCountry: "VN",
  destinationLocationLatitude: 10, destinationLocationLongitude: 105.8, version: 1,
  requestedPickupDate: inHours(30), requestedDeliveryDate: inHours(36),
};

interface Backend {
  denied?: string[];
  error?: unknown;
  items?: { quantity: number }[];
  load?: Load;
  trip?: BaseRecord;
}

const requests: string[] = [];

const renderQuickView = async ({ denied = [], error, items = [], load = base, trip }: Backend = {}) => {
  const answer = (url: string): unknown => {
    requests.push(url);
    if (url.endsWith("/items")) return { loadId: load.id, items };
    if (url.endsWith("/stops")) return trip ? [{ id: "s1", loadId: load.id }] : [];
    return { items: trip ? [trip] : [] };
  };
  const dataProvider = {
    getApiUrl: () => "",
    getOne: async ({ resource }: { resource: string }) => {
      requests.push(resource);
      if (resource === "loads" && error) throw error;
      return { data: { loads: load, customers: { id: "c1", contactName: "Lê Thu Hà", contactPhone: "0909 123 456" } }[resource] ?? { id: "t1" } };
    },
    custom: async ({ url }: { url: string }) => ({ data: answer(url) }),
  } as unknown as DataProvider;
  const i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });

  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <Refine
          accessControlProvider={{ can: async ({ resource }) => ({ can: !denied.includes(String(resource)) }) }}
          dataProvider={dataProvider}
          options={{ disableTelemetry: true, reactQuery: { clientConfig: { defaultOptions: { queries: { retry: false } } } } }}
        >
          <I18nextProvider i18n={i18n}>
            <LoadQuickView id="a" onClose={vi.fn()} />
          </I18nextProvider>
        </Refine>
      </QueryClientProvider>
    </MemoryRouter>,
  );
};

const gaps = (count: number) =>
  vi.mocked(fetchLoadsAiOverview).mockResolvedValue({ a: { loadId: "a", blockingGapsCount: count, dispatchState: "not_started" } });
const mainButtons = () =>
  within(screen.getByRole("dialog")).getAllByRole("link").filter((link) => link.classList.contains("ant-btn"));

beforeEach(() => {
  requests.length = 0;
  vi.mocked(fetchAiFeatures).mockReset().mockResolvedValue({ enabled: true, dryRun: false });
  vi.mocked(fetchLoadsAiOverview).mockReset().mockResolvedValue({});
});

describe("ngăn xem nhanh của đơn hàng", () => {
  it("hiện tuyến, hàng hóa, khách và người liên hệ gọi được", async () => {
    await renderQuickView({ items: [{ quantity: 3 }, { quantity: 2 }] });

    const drawer = await screen.findByRole("dialog", { name: /^Đơn 1024/u });
    for (const text of [
      "KCN Sóng Thần 1, Dĩ An, Bình Dương", /cách 183 km$/u, "4.000 kg", "12 m³", "Ghép xe", "Không", "PO-7781", "Nhập tay",
      "Lê Thị Lan", /6\.800\.000/u,
    ]) expect(within(drawer).getByText(text)).toBeInTheDocument();
    expect(await within(drawer).findByText("5 kiện")).toBeInTheDocument();
    expect(await within(drawer).findByRole("link", { name: "0909 123 456" })).toHaveAttribute("href", "tel:0909123456");
    expect(within(drawer).getByRole("link", { name: "Minh Phát" })).toHaveAttribute("href", "/customers/show/c1");
    expect(within(drawer).getByTestId("route-map")).toBeInTheDocument();
  });

  it("đơn chưa khai dòng hàng thì bỏ dòng số kiện, không ghi 0 kiện", async () => {
    await renderQuickView();

    await screen.findByText("4.000 kg");
    await waitFor(() => expect(requests.some((request) => request.endsWith("/items"))).toBe(true));
    expect(screen.queryByText("Số kiện")).not.toBeInTheDocument();
  });

  it.each<[string, Partial<Load>, number, string, string, string]>([
    ["đủ thông tin", {}, 0, "Đủ thông tin, đang chờ xe.", "Điều phối đơn này", "/tms/dispatch?shipment=a"],
    ["thiếu thông tin", { status: "DRAFT" }, 2, "Chưa xếp xe được vì còn thiếu thông tin.", "Bổ sung thông tin", "/loads/show/a?tab=missing"],
    ["chưa có trọng lượng", { weightLbs: null }, 0, "Đang chờ xe, chưa có trọng lượng.", "Điều phối đơn này", "/tms/dispatch?shipment=a"],
    ["đã có xe", { status: "ASSIGNED", assignedTruckId: "t1" }, 0, "Đã có xe, chờ lấy hàng.", "Theo dõi chuyến", "/tms/dispatch?tab=tracking&truck=t1&shipment=a"],
    ["đã giao", { status: "DELIVERED", deliveredAt: inHours(-1) }, 0, "Đã giao hàng.", "Lập hóa đơn", "/loads/show/a?tab=financial"],
  ])("%s: đúng một câu tình trạng và một nút chính", async (_name, fields, gapCount, notice, button, href) => {
    gaps(gapCount);
    await renderQuickView({ load: { ...base, ...fields } });

    expect(await screen.findByText(notice)).toBeInTheDocument();
    const [full, main, ...others] = mainButtons();
    expect(full).toHaveAttribute("href", "/loads/show/a");
    expect(main).toHaveTextContent(button);
    expect(main).toHaveAttribute("href", href);
    expect(others).toHaveLength(0);
  });

  it("chưa hỏi được thông tin thiếu thì không nói là đủ thông tin", async () => {
    vi.mocked(fetchAiFeatures).mockResolvedValue({ enabled: false, dryRun: false });
    await renderQuickView();

    expect(await screen.findByText("Đang chờ xe.")).toBeInTheDocument();
    expect(screen.queryByText(/Đủ thông tin/u)).not.toBeInTheDocument();
  });

  it("đơn trễ giao thì báo trễ; biết chắc chuyến nào thì nút mở thẳng chuyến đó", async () => {
    await renderQuickView({
      load: { ...base, status: "IN_TRANSIT", assignedTruckId: "t1", assignedTruckNumber: "51D-117.03", pickedUpAt: inHours(-5), requestedPickupDate: inHours(-5), requestedDeliveryDate: inHours(-2) },
      trip: { id: "p1", number: 310, status: "IN_PROGRESS" },
    });

    expect(await screen.findByText("Trễ giờ hẹn giao 2 giờ.")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "310" })).toHaveAttribute("href", "/trips/show/p1");
    expect(screen.getByRole("link", { name: "Theo dõi chuyến" })).toHaveAttribute("href", "/trips/show/p1");
    expect(screen.getByText(/51D-117\.03/u)).toBeInTheDocument();
  });

  it("đơn đã hủy thì không còn nút chính", async () => {
    await renderQuickView({ load: { ...base, status: "CANCELLED" } });

    expect(await screen.findByText("Đơn đã hủy.")).toBeInTheDocument();
    expect(mainButtons()).toHaveLength(1);
  });

  it("không được xem chuyến, không được lập hóa đơn thì không hỏi API và không hiện nút", async () => {
    await renderQuickView({ denied: ["trips", "invoices"], load: { ...base, status: "DELIVERED", assignedTruckId: "t1" } });

    await screen.findByText("Đã giao hàng.");
    expect(mainButtons()).toHaveLength(1);
    expect(requests.some((request) => request.includes("/api/trips"))).toBe(false);
  });

  it("không có quyền xem đơn thì báo không có quyền và không gọi API đơn", async () => {
    await renderQuickView({ denied: ["loads"] });

    expect(await screen.findByText("Không có quyền truy cập")).toBeInTheDocument();
    expect(requests).not.toContain("loads");
  });

  it("lỗi tải thì báo lỗi và cho thử lại", async () => {
    await renderQuickView({ error: new ApiHttpError({ message: "x", statusCode: 500, code: "INTERNAL_ERROR", requestId: "r" }) });

    expect(await screen.findByRole("button", { name: "Thử lại" })).toBeInTheDocument();
    expect(screen.queryByTestId("route-map")).not.toBeInTheDocument();
  });
});
