/** Backend giả cho màn Đơn hàng: trả dữ liệu theo đúng hợp đồng API và ghi lại các lượt gọi. */
import type { Page } from "@playwright/test";

import { at, failure, openApp, paged, type AppApi } from "./appApi";

const id = (n: number) => `00000000-0000-4000-8000-00000000${n}`;

const base = {
  type: "LTL", source: "MANUAL", version: 1, isHazmat: false, isInProximity: false, isDeleted: false,
  customerId: id(9001), customerName: "Minh Phát", deliveryCostCurrency: "VND",
  assignedDispatcherId: id(9101), assignedDispatcherName: "Lê Thị Lan",
  originAddressLine1: "KCN Sóng Thần 1", originAddressCity: "Dĩ An", originAddressState: "Bình Dương", originAddressCountry: "VN", originAddressZipCode: "750000",
  originLocationLatitude: 10.895, originLocationLongitude: 106.752,
  destinationAddressLine1: "Kho Cái Răng", destinationAddressCity: "Cái Răng", destinationAddressState: "Cần Thơ", destinationAddressCountry: "VN", destinationAddressZipCode: "900000",
  destinationLocationLatitude: 10.001, destinationLocationLongitude: 105.785,
};

export const orders = () => [
  { ...base, id: id(1024), number: 1024, name: "Nước giải khát", status: "OPEN", distance: 113.71, weightLbs: 8818.49, volumeCuft: 423.78, deliveryCostAmount: 6_800_000, requestedPickupDate: at(1.35), requestedDeliveryDate: at(6.4), externalBrokerReference: "PO-7781" },
  { ...base, id: id(1026), number: 1026, name: "Tủ lạnh", status: "DRAFT", type: "STANDARD", source: "EDI", customerId: id(9002), customerName: "Điện máy Tân Long", distance: 36.04, weightLbs: null, volumeCuft: null, deliveryCostAmount: 2_400_000, requestedPickupDate: at(20), requestedDeliveryDate: null, originAddressCity: "Cát Lái", originAddressState: "TP.HCM", destinationAddressCity: "Bến Cát", destinationAddressState: "Bình Dương" },
  { ...base, id: id(1021), number: 1021, name: "Ghế gỗ", status: "IN_TRANSIT", type: "FTL", customerId: id(9003), customerName: "Nội thất Gia Hưng", distance: 63.38, weightLbs: 5732.02, volumeCuft: 494.41, deliveryCostAmount: 3_200_000, assignedTruckId: id(9201), assignedTruckNumber: "51D-117.03", pickedUpAt: at(-4), requestedPickupDate: at(-4), requestedDeliveryDate: at(-0.6) },
  { ...base, id: id(1022), number: 1022, name: "Hạt nhựa", status: "DELIVERED", source: "API", customerId: id(9004), customerName: "Nhựa Đại Thành", distance: 48.47, weightLbs: 1984.16, volumeCuft: 127.13, deliveryCostAmount: 1_900_000, assignedTruckId: id(9202), assignedTruckNumber: "60C-305.77", pickedUpAt: at(-9), deliveredAt: at(-5), requestedPickupDate: at(-9), requestedDeliveryDate: at(-4) },
  { ...base, id: id(1018), number: 1018, name: "Thuốc", status: "CANCELLED", type: "REEFER", source: "CUSTOMER_PORTAL", customerId: id(9005), customerName: "Dược Hòa Bình", distance: 21.13, weightLbs: 705.48, volumeCuft: 42.38, deliveryCostAmount: 1_200_000, cancelledAt: at(-30), requestedPickupDate: at(-26), requestedDeliveryDate: at(-22) },
];

export interface OrdersFixture {
  locale?: string;
  /** Ép một đường dẫn trả lỗi, ví dụ `{ "/api/loads": 500 }`. */
  failures?: Record<string, number>;
  loads?: Record<string, unknown>[];
  roles?: string[];
}

type Load = Record<string, unknown>;

/** Các đường dẫn của đơn hàng, dùng lại được cho màn khác có nhắc tới đơn. */
export const ordersApi = (loads: Load[] = orders()): AppApi => ({
  "GET /api/loads": ({ query: { customerId, search, status } }) =>
    paged(loads.filter((load) =>
      (!status || load.status === status) && (!customerId || load.customerId === customerId)
      && (!search || String(load.name).toLowerCase().includes(search.toLowerCase())))),
  "GET /api/loads/:id": ({ params }) => loads.find((load) => load.id === params.id) ?? failure(404, "NOT_FOUND"),
  "PUT /api/loads/:id": ({ body, params }) => {
    const load = loads.find((item) => item.id === params.id) ?? {};
    return Object.assign(load, body, { version: Number(load.version) + 1 });
  },
  "GET /api/loads/:id/items": ({ params }) => ({
    loadId: params.id, items: [{ id: "i1", lineNo: 1, description: "Thùng", quantity: 5, unit: "CARTON" }],
  }),
  "GET /api/loads/:id/timeline": ({ params }) => {
    const load = loads.find((item) => item.id === params.id);
    const events = [
      load?.deliveredAt && { id: "e3", eventType: "DELIVERED", newStatus: "DELIVERED", occurredAt: load.deliveredAt, source: "DRIVER", note: "Giao đủ hàng, xe rời điểm giao" },
      load?.pickedUpAt && { id: "e2", eventType: "PICKED_UP", newStatus: "IN_TRANSIT", occurredAt: load.pickedUpAt, source: "DRIVER" },
      { id: "e1", eventType: "CREATED", newStatus: "OPEN", occurredAt: at(-48), source: "DISPATCHER" },
    ].filter(Boolean);
    return { loadId: params.id, loadNumber: String(load?.number), currentStatus: load?.status, events };
  },
  "GET /api/loads/:id/exceptions": [],
  "GET /api/loads/:id/eta": ({ params }) =>
    params.id === id(1021)
      ? { loadId: params.id, tripId: "p1", available: true, computedAt: at(0), deliveryEta: at(0.8), deliveryEtaSource: "ROUTED", deliveryLateMinutes: 84, limitations: ["SERVICE_TIME_NOT_MODELLED"] }
      : { loadId: params.id, available: false, limitations: [] },
  "GET /api/loads/:id/financial-summary": ({ params }) => {
    const metric = (value: number) => ({ availability: "AVAILABLE", unit: "CURRENCY", value });
    return {
      loadId: params.id, currency: "VND", actualRevenue: 0, actualCost: 1_150_000,
      allocatedProfitMetric: metric(750_000), contributionMarginMetric: metric(750_000),
    };
  },
  "GET /api/lark/base/loads/:id/sync": ({ params }) => ({ loadId: params.id, state: "SYNCED", lastSyncedAt: at(-2) }),
  "GET /api/documents": ({ query: { loadId } }) =>
    paged(loadId === id(1022) ? [{
      id: "d1", ownerType: "load", loadId, fileName: "bien-ban-1022.jpg", description: "Biên bản giao hàng có chữ ký",
      type: "proof_of_delivery", status: "active", capturedAt: at(-5),
    }] : []),
  "GET /api/customers/:id": ({ params }) => ({ id: params.id, name: "Khách", contactName: "Lê Thu Hà", contactPhone: "0909 123 456" }),
  "GET /api/employees/:id": ({ params }) => ({ id: params.id, firstName: "Lan", lastName: "Lê Thị", fullName: "Lê Thị Lan" }),
  "GET /api/trucks/:id": ({ params }) => ({
    id: params.id, number: "51D-117.03", licensePlate: "51D-117.03", status: "IN_USE", type: "BOX_TRUCK", vehicleCapacity: 8000,
    isHazmatPlacarded: false, adrEquipmentIsAdrCertified: false, currentLocationLatitude: 10.45, currentLocationLongitude: 106.3,
  }),
  "GET /api/trips": ({ query }) =>
    paged(query.loadId === id(1021) ? [{ id: "p1", number: 310, name: "Chuyến 310", status: "IN_PROGRESS", totalDistance: 60 }] : []),
  "GET /api/trips/p1/stops": [{ id: "s1", loadId: id(1021), sequence: 1, type: "PICKUP", status: "DEPARTED" }],
  "GET /api/ai/features": { gapDetection: true, dispatchOptimization: true, dryRun: false },
  "GET /api/ai/gaps": ({ query: { loadId } }) => {
    const draft = loads.find((item) => item.id === loadId && item.status === "DRAFT");
    const gaps = draft && !draft.requestedDeliveryDate ? [
      { id: "g1", loadId, ruleCode: "MISSING_DELIVERY_SCHEDULE", fieldName: "requestedDeliveryDate", severity: "BLOCKING", status: "NEEDS_HUMAN", questionTemplate: "", askCount: 3, maxAsks: 3 },
      { id: "g2", loadId, ruleCode: "NOTE_CONFLICT", fieldName: "notes", severity: "WARNING", status: "OPEN", questionTemplate: "Ghi chú đơn hàng #1026 yêu cầu xe đông lạnh nhưng loại đơn đang là STANDARD.", proposedValue: "REEFER", askCount: 0, maxAsks: 3 },
    ] : [];
    return { loadId, hasBlockingGaps: gaps.length > 0, blockingCount: gaps.length ? 1 : 0, warningCount: gaps.length ? 1 : 0, gaps };
  },
  "POST /api/ai/gaps/check": { analyzedLoadCount: 1, totalGapsFound: 0, newGapsCount: 0, autoResolvedCount: 1 },
  "POST /api/ai/loads/overview": () =>
    loads.map((item) => ({
      loadId: item.id, blockingGapsCount: item.status === "DRAFT" && !item.requestedDeliveryDate ? 1 : 0, dispatchStatus: "UNASSIGNED",
    })),
});

/** Mở app ở địa chỉ `address`; trả về danh sách lượt gọi API dạng `GET /api/loads?page=1`. */
export const openOrders = (page: Page, address: string, { failures = {}, loads, locale, roles }: OrdersFixture = {}) =>
  openApp(page, address, {
    api: {
      ...Object.fromEntries(Object.entries(failures).map(([pathname, status]) => [`GET ${pathname}`, failure(status)])),
      ...Object.fromEntries(Object.entries(ordersApi(loads)).filter(([key]) => !failures[key.replace("GET ", "")])),
    },
    locale,
    roles,
  });

const sites = [
  { id: "00000000-0000-4000-8000-00000000a001", name: "Kho Minh Phát, KCN Sóng Thần 1", code: "MP-ST1", addressLine1: "Đường số 6, KCN Sóng Thần 1", addressCity: "Dĩ An", addressState: "Bình Dương", addressZipCode: "820000", addressCountry: "VN", latitude: 10.895, longitude: 106.752, workingHoursOpen: "06:00:00", workingHoursClose: "22:00:00" },
  { id: "00000000-0000-4000-8000-00000000a002", name: "Kho Cái Răng", code: "CR-01", addressLine1: "Quốc lộ 1A", addressCity: "Cái Răng", addressState: "Cần Thơ", addressZipCode: "900000", addressCountry: "VN", latitude: 10.001, longitude: 105.785 },
];

export interface CreatedOrder {
  /** Thân của lệnh tạo đơn. */
  load?: Record<string, unknown>;
  /** Thân của lệnh lưu dòng hàng. */
  items?: Record<string, unknown>;
}

/** Phần thêm cho trang tạo đơn: kho bãi, báo giá, lệnh tạo và lệnh lưu dòng hàng. */
export const createOrderApi = (sent: CreatedOrder = {}, { itemsFail = false } = {}): AppApi => ({
  ...ordersApi(),
  "GET /api/customers": paged([{ id: "00000000-0000-4000-8000-00000000c001", name: "Minh Phát", contactName: "Lê Thu Hà", contactPhone: "0909 123 456" }]),
  "GET /api/customers/:id": ({ params }) => ({ id: params.id, name: "Minh Phát", contactName: "Lê Thu Hà", contactPhone: "0909 123 456" }),
  "GET /api/terminals": paged(sites),
  "GET /api/terminals/:id": ({ params }) => sites.find((site) => site.id === params.id) ?? failure(404, "NOT_FOUND"),
  "POST /api/rating/quote": ({ body }) => ({
    quoteKind: "ESTIMATE", ruleId: "r1", ruleVersion: 3, method: "PER_MILE", baseRate: 60_000, minimumCharge: null, maximumCharge: null,
    pricingDate: body.pickupDate, route: { provider: "OSRM", distanceMeters: 183_000, durationSeconds: 13_800, eligibleMiles: 113.71 },
    lines: [{ componentType: "LINEHAUL", sourceId: "r1", description: "Linehaul", unroundedAmount: 6_800_000, amount: 6_800_000, currency: "VND" }],
    subtotal: 6_800_000, currency: "VND", currencyScale: 0, taxAvailability: "NOT_INCLUDED_SEPARATE_POLICY",
    roundingPolicyCode: "RatingPolicyV1", roundingPolicyVersion: 1, calculatedAt: at(0), inputHash: "in-hash", resultHash: "res-hash",
  }),
  "POST /api/loads": ({ body }) => {
    sent.load = body;
    return { ...body, id: id(1028), number: 1028, version: 1, customerName: "Minh Phát" };
  },
  "PUT /api/loads/:id/items": ({ body, params }) => {
    sent.items = body;
    return itemsFail ? failure(500) : { loadId: params.id, items: (body.items as object[]).map((item, index) => ({ id: `i${index}`, lineNo: index + 1, ...item })) };
  },
});
