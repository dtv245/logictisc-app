/** Backend giả cho màn Đơn hàng: trả dữ liệu theo đúng hợp đồng API và ghi lại các lượt gọi. */
import type { Page } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HTML = path.join(path.dirname(fileURLToPath(import.meta.url)), "app-fixture.html");
const HOUR = 3_600_000;
const at = (hours: number) => new Date(Date.now() + hours * HOUR).toISOString();

const base = {
  type: "LTL", source: "MANUAL", version: 1, isHazmat: false, isInProximity: false, isDeleted: false,
  customerId: "c1", customerName: "Minh Phát", deliveryCostCurrency: "VND",
  assignedDispatcherId: "u1", assignedDispatcherName: "Lê Thị Lan",
  originAddressLine1: "KCN Sóng Thần 1", originAddressCity: "Dĩ An", originAddressState: "Bình Dương", originAddressCountry: "VN", originAddressZipCode: "750000",
  originLocationLatitude: 10.895, originLocationLongitude: 106.752,
  destinationAddressLine1: "Kho Cái Răng", destinationAddressCity: "Cái Răng", destinationAddressState: "Cần Thơ", destinationAddressCountry: "VN", destinationAddressZipCode: "900000",
  destinationLocationLatitude: 10.001, destinationLocationLongitude: 105.785,
};
const id = (n: number) => `00000000-0000-4000-8000-00000000${n}`;

export const orders = () => [
  { ...base, id: id(1024), number: 1024, name: "Nước giải khát", status: "OPEN", distance: 113.71, weightLbs: 8818.49, volumeCuft: 423.78, deliveryCostAmount: 6_800_000, requestedPickupDate: at(1.35), requestedDeliveryDate: at(6.4), externalBrokerReference: "PO-7781" },
  { ...base, id: id(1026), number: 1026, name: "Tủ lạnh", status: "DRAFT", type: "STANDARD", source: "EDI", customerId: "c2", customerName: "Điện máy Tân Long", distance: 36.04, weightLbs: null, volumeCuft: null, deliveryCostAmount: 2_400_000, requestedPickupDate: at(20), requestedDeliveryDate: null, originAddressCity: "Cát Lái", originAddressState: "TP.HCM", destinationAddressCity: "Bến Cát", destinationAddressState: "Bình Dương" },
  { ...base, id: id(1021), number: 1021, name: "Ghế gỗ", status: "IN_TRANSIT", type: "FTL", customerId: "c3", customerName: "Nội thất Gia Hưng", distance: 63.38, weightLbs: 5732.02, volumeCuft: 494.41, deliveryCostAmount: 3_200_000, assignedTruckId: "t1", assignedTruckNumber: "51D-117.03", pickedUpAt: at(-4), requestedPickupDate: at(-4), requestedDeliveryDate: at(-0.6) },
  { ...base, id: id(1022), number: 1022, name: "Hạt nhựa", status: "DELIVERED", source: "API", customerId: "c4", customerName: "Nhựa Đại Thành", distance: 48.47, weightLbs: 1984.16, volumeCuft: 127.13, deliveryCostAmount: 1_900_000, assignedTruckId: "t2", assignedTruckNumber: "60C-305.77", pickedUpAt: at(-9), deliveredAt: at(-5), requestedPickupDate: at(-9), requestedDeliveryDate: at(-4) },
  { ...base, id: id(1018), number: 1018, name: "Thuốc", status: "CANCELLED", type: "REEFER", source: "CUSTOMER_PORTAL", customerId: "c5", customerName: "Dược Hòa Bình", distance: 21.13, weightLbs: 705.48, volumeCuft: 42.38, deliveryCostAmount: 1_200_000, cancelledAt: at(-30), requestedPickupDate: at(-26), requestedDeliveryDate: at(-22) },
];

export interface OrdersFixture {
  locale?: string;
  /** Ép một đường dẫn trả lỗi, ví dụ `{ "/api/loads": 500 }`. */
  failures?: Record<string, number>;
  loads?: Record<string, unknown>[];
  roles?: string[];
}

/** Mở app ở địa chỉ `address`; trả về danh sách lượt gọi API dạng `GET /api/loads?page=1`. */
export const openOrders = async (page: Page, address: string, { failures = {}, loads = orders(), locale, roles }: OrdersFixture = {}) => {
  const calls: string[] = [];
  await page.addInitScript((fixture) => Object.assign(window, { appFixture: fixture }), { locale, roles });
  await page.route((url) => !url.pathname.startsWith("/e2e/"), async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.resourceType() === "document") return route.fulfill({ path: HTML, contentType: "text/html" });
    if (!url.pathname.startsWith("/api/")) return route.fallback();

    calls.push(`${request.method()} ${url.pathname}${url.search}`);
    const reply = (data: unknown, status = 200) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify({
          success: status < 400, code: status < 400 ? "OK" : "INTERNAL_ERROR", message: "", data, errors: [],
          meta: { timestamp: new Date().toISOString(), path: url.pathname, requestId: "e2e" },
        }),
      });
    const paged = (items: unknown[]) => reply({ items, totalItems: items.length, totalPages: 1, currentPage: 1, pageSize: 20, hasNext: false });

    const failure = failures[url.pathname];
    if (failure) return reply(null, failure);
    if (url.pathname === "/api/loads") {
      const { customerId, search, status } = Object.fromEntries(url.searchParams);
      return paged(loads.filter((load) =>
        (!status || load.status === status) && (!customerId || load.customerId === customerId)
        && (!search || String(load.name).toLowerCase().includes(search.toLowerCase()))));
    }
    const load = loads.find((item) => url.pathname === `/api/loads/${String(item.id)}`);
    if (load && request.method() === "PUT") {
      return reply(Object.assign(load, request.postDataJSON(), { version: Number(load.version) + 1 }));
    }
    if (load) return reply(load);
    if (url.pathname.endsWith("/items")) return reply({ loadId: "", items: [{ id: "i1", lineNo: 1, description: "Thùng", quantity: 5, unit: "CARTON" }] });
    if (url.pathname.startsWith("/api/customers/")) return reply({ id: url.pathname.split("/").at(-1), name: "Khách", contactName: "Lê Thu Hà", contactPhone: "0909 123 456" });
    if (url.pathname.startsWith("/api/trucks/")) return reply({ id: url.pathname.split("/").at(-1), number: "51D-117.03", licensePlate: "51D-117.03", status: "IN_USE", type: "BOX_TRUCK", vehicleCapacity: 8000, isHazmatPlacarded: false, adrEquipmentIsAdrCertified: false, currentLocationLatitude: 10.45, currentLocationLongitude: 106.3 });
    if (url.pathname === "/api/trips") return paged(url.searchParams.get("loadId") === id(1021) ? [{ id: "p1", number: 310, name: "Chuyến 310", status: "IN_PROGRESS", totalDistance: 60 }] : []);
    if (url.pathname === "/api/trips/p1/stops") return reply([{ id: "s1", loadId: id(1021), sequence: 1, type: "PICKUP", status: "DEPARTED" }]);
    if (url.pathname === "/api/ai/features") return reply({ gapDetection: true, dispatchOptimization: true, dryRun: false });
    if (url.pathname === "/api/ai/gaps") {
      const loadId = url.searchParams.get("loadId");
      const draft = loads.find((item) => item.id === loadId && item.status === "DRAFT");
      const gaps = draft && !draft.requestedDeliveryDate ? [
        { id: "g1", loadId, ruleCode: "MISSING_DELIVERY_SCHEDULE", fieldName: "requestedDeliveryDate", severity: "BLOCKING", status: "NEEDS_HUMAN", questionTemplate: "", askCount: 3, maxAsks: 3 },
        { id: "g2", loadId, ruleCode: "NOTE_CONFLICT", fieldName: "notes", severity: "WARNING", status: "OPEN", questionTemplate: "Ghi chú đơn hàng #1026 yêu cầu xe đông lạnh nhưng loại đơn đang là STANDARD.", proposedValue: "REEFER", askCount: 0, maxAsks: 3 },
      ] : [];
      return reply({ loadId, hasBlockingGaps: gaps.length > 0, blockingCount: gaps.length ? 1 : 0, warningCount: gaps.length ? 1 : 0, gaps });
    }
    if (url.pathname === "/api/ai/gaps/check") return reply({ analyzedLoadCount: 1, totalGapsFound: 0, newGapsCount: 0, autoResolvedCount: 1 });
    if (url.pathname === "/api/ai/loads/overview") {
      return reply(loads.map((item) => ({ loadId: item.id, blockingGapsCount: item.status === "DRAFT" && !item.requestedDeliveryDate ? 1 : 0, dispatchStatus: "UNASSIGNED" })));
    }
    return paged([]);
  });
  await page.goto(address);
  return calls;
};
