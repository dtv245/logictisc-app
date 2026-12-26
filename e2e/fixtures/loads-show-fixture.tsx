/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Fixture trình duyệt cho trang Load Show (TMS-05). Dữ liệu chỉ dùng trong test Playwright:
 * Load đã điều phối vào một chuyến có 3 điểm dừng (2 của Load này) và 2 tài xế (chính/phụ).
 */
import React from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import { Refine } from "@refinedev/core";
import routerProvider from "@refinedev/react-router-v6";
import { App as AntdApp } from "antd";
import axios from "axios";

import { initializeAppI18n } from "../../src/locales";
import { ThemeProvider } from "../../src/components/layout/ThemeProvider";
import "@/styles/global.scss";
import { LoadShow } from "../../src/pages/loads/show";
import type { Load } from "../../src/types/loads/load.types";

const i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
const role = new URLSearchParams(window.location.search).get("role") ?? "ADMIN";

const sampleLoad: Load = {
  id: "101",
  number: 48291,
  name: "Hàng tiêu dùng HCM → Hà Nội",
  type: "FTL",
  status: "IN_TRANSIT",
  distance: 1069.07,
  isInProximity: false,
  customerId: "cust-1",
  customerName: "Công ty TNHH Minh Phát",
  assignedDispatcherName: "Lê Thị Lan",
  source: "MANUAL",
  isHazmat: true,
  hazmatClass: "3",
  unNumber: "UN1203",
  weightLbs: 22046.23,
  volumeCuft: 1059.44,
  deliveryCostAmount: 21500000,
  deliveryCostCurrency: "VND",
  version: 2,
  requestedPickupDate: "2026-12-19T01:00:00Z",
  requestedDeliveryDate: "2026-12-21T09:00:00Z",
  dispatchedAt: "2026-12-19T00:30:00Z",
  pickedUpAt: "2026-12-19T01:40:00Z",
  originAddressLine1: "12 Nguyễn Huệ",
  originAddressCity: "Quận 1",
  originAddressState: "Hồ Chí Minh",
  originAddressCountry: "Việt Nam",
  originLocationLatitude: 10.7769,
  originLocationLongitude: 106.7009,
  destinationAddressLine1: "2 Tràng Tiền",
  destinationAddressCity: "Hoàn Kiếm",
  destinationAddressState: "Hà Nội",
  destinationAddressCountry: "Việt Nam",
  destinationLocationLatitude: 21.0245,
  destinationLocationLongitude: 105.8572,
  notes: "Hàng dễ cháy, xếp xa nguồn nhiệt. Liên hệ kho trước 30 phút.",
};

const customer = { id: "cust-1", name: "Công ty TNHH Minh Phát", phone: "028 3823 4567", email: "kt@minhphat.vn",
  taxId: "0312345678", addressLine1: "45 Lê Lợi", addressCity: "Quận 1", addressState: "Hồ Chí Minh", status: "active",
  code: "MINHPHAT", contactName: "Lê Thu Hà", contactPhone: "0909 123 456" };
/** Dòng hàng: tổng 10.000 kg (22046,23 lbs) khớp trọng lượng Load; thể tích chỉ có ở một dòng. */
const loadItems = {
  loadId: "101",
  items: [
    { id: "i1", lineNo: 1, description: "Gạo ST25 bao 50kg", sku: "ST25-50", quantity: 120, unit: "BAG", weightLbs: 13227.74, volumeCuft: 600 },
    { id: "i2", lineNo: 2, description: "Nước mắm thùng 12 chai", sku: null, quantity: 400, unit: "CARTON", weightLbs: 8818.49, volumeCuft: null },
  ],
  totalWeightLbs: 22046.23, totalVolumeCuft: 600, loadWeightLbs: 22046.23, loadVolumeCuft: 1059.44,
};
const truck = { id: "truck-1", number: "TRK-07", licensePlate: "51C-123.45", type: "BOX_TRUCK", vehicleCapacity: 15000, status: "in_use" };
const trip = { id: "trip-1", number: 512, name: "HCM - HN tuyến 1A", status: "IN_PROGRESS", totalDistance: 1069.07,
  truckId: "truck-1", truckNumber: "51C-123.45", dispatchedAt: "2026-12-19T00:30:00Z", plannedDistanceMiles: 1069.07, version: 4 };
/** ETA do backend tính (GET /api/loads/101/eta và /api/trips/trip-1/eta). */
const loadEta = { loadId: "101", tripId: "trip-1", available: true, computedAt: "2026-12-19T06:00:00Z",
  pickupEta: "2026-12-19T01:05:00Z", pickupEtaSource: "ACTUAL", deliveryEta: "2026-12-21T10:40:00Z", deliveryEtaSource: "ROUTED",
  deliveryLateMinutes: 40, limitations: [] };
const tripEta = { tripId: "trip-1", tripStatus: "IN_PROGRESS", computedAt: "2026-12-19T06:00:00Z", serviceMinutesPerStop: 0,
  startSource: "TRUCK_LOCATION", limitations: [],
  stops: [
    { stopId: "s1", loadId: "101", type: "PICKUP", order: 1, status: "DEPARTED", etaSource: "ACTUAL", eta: "2026-12-19T01:05:00Z", lateMinutes: 0 },
    { stopId: "s2", loadId: "202", type: "DELIVERY", order: 2, status: "PENDING", etaSource: "ROUTED", eta: "2026-12-20T02:00:00Z", lateMinutes: null },
    { stopId: "s3", loadId: "101", type: "DELIVERY", order: 3, status: "PENDING", etaSource: "ROUTED", eta: "2026-12-21T10:40:00Z", lateMinutes: 40 },
  ] };
const loadExceptions = [
  { id: "ex-1", loadId: "101", type: "DELAY", reason: "Kẹt xe trên cao tốc Pháp Vân", occurredAt: "2026-12-19T09:00:00Z",
    resolved: false, reportedByName: "Lan Điều phối", createdAt: "2026-12-19T09:05:00Z" },
  { id: "ex-2", loadId: "101", type: "DOCUMENTATION", reason: "Thiếu phiếu xuất kho", occurredAt: "2026-12-19T01:20:00Z",
    resolved: true, resolvedAt: "2026-12-19T02:00:00Z", resolution: "Kho gửi bản scan", reportedByName: "Lan Điều phối", createdAt: "2026-12-19T01:25:00Z" },
];
const stops = [
  { id: "s1", tripId: "trip-1", loadId: "101", order: 1, type: "pickup", status: "DEPARTED", addressLine1: "12 Nguyễn Huệ", addressCity: "Quận 1",
    appointmentStart: "2026-12-19T01:00:00Z", appointmentEnd: "2026-12-19T02:00:00Z", arrivedAt: "2026-12-19T01:05:00Z",
    serviceStartedAt: "2026-12-19T01:10:00Z", serviceCompletedAt: "2026-12-19T01:35:00Z", departedAt: "2026-12-19T01:40:00Z", dwellMinutes: 35 },
  { id: "s2", tripId: "trip-1", loadId: "202", order: 2, type: "delivery", status: "PENDING", addressLine1: "KCN Hòa Khánh", addressCity: "Đà Nẵng" },
  { id: "s3", tripId: "trip-1", loadId: "101", order: 3, type: "delivery", status: "PENDING", addressLine1: "2 Tràng Tiền", addressCity: "Hoàn Kiếm",
    appointmentStart: "2026-12-21T08:00:00Z", appointmentEnd: "2026-12-21T10:00:00Z" },
];
const drivers = [
  { id: "a1", tripId: "trip-1", driverId: "d1", driverName: "Nguyễn Văn An", assignmentType: "PRIMARY", assignedAt: "2026-12-19T00:30:00Z",
    effectiveFrom: "2026-12-19T00:30:00Z", plannedMiles: 1069, isActive: true },
  { id: "a2", tripId: "trip-1", driverId: "d2", driverName: "Trần Minh Bảo", assignmentType: "SECONDARY", assignedAt: "2026-12-19T00:30:00Z",
    effectiveFrom: "2026-12-19T00:30:00Z", plannedMiles: 1069, isActive: true },
];
const timeline = { loadId: "101", loadNumber: "48291", currentStatus: "IN_TRANSIT", events: [
  { id: "e1", loadId: "101", eventType: "LOAD_CREATED", newStatus: "OPEN", occurredAt: "2026-12-18T09:00:00Z", source: "WEB", note: "Lê Thị Lan tạo Load" },
  { id: "e2", loadId: "101", tripId: "trip-1", eventType: "DISPATCHED", previousStatus: "OPEN", newStatus: "DISPATCHED", occurredAt: "2026-12-19T00:30:00Z", source: "WEB", note: "Điều phối vào chuyến #512" },
  { id: "e3", loadId: "101", tripId: "trip-1", tripStopId: "s1", eventType: "PICKED_UP", previousStatus: "DISPATCHED", newStatus: "PICKED_UP", occurredAt: "2026-12-19T01:40:00Z", source: "DRIVER_APP", note: "Đã lấy hàng" },
] };

// AI tắt trong fixture: không gọi dịch vụ AI.
axios.interceptors.request.use(async (config) => {
  if ((config.url || "").includes("/api/ai/features")) {
    config.adapter = async () => ({ data: { enabled: false, dryRun: false }, status: 200, statusText: "OK", headers: {}, config });
  }
  return config;
});

const dataProvider = {
  getOne: async ({ resource }: { resource: string }) => ({
    data: (resource === "loads" ? sampleLoad : resource === "customers" ? customer : resource === "trucks" ? truck : {}) as any,
  }),
  getList: async () => ({ data: [], total: 0 }),
  getMany: async () => ({ data: [] }),
  create: async () => ({ data: {} as any }),
  update: async () => ({ data: {} as any }),
  deleteOne: async () => ({ data: {} as any }),
  getApiUrl: () => "/api",
  custom: async ({ url }: { url: string }) => {
    if (url.endsWith("/timeline")) return { data: timeline };
    if (url === "/api/trips") return { data: { items: [trip], total: 1 } };
    if (url.endsWith("/trip-1/stops")) return { data: stops };
    if (url.endsWith("/trip-1/drivers")) return { data: drivers };
    if (url.endsWith("/loads/101/items")) return { data: loadItems };
    if (url.endsWith("/loads/101/eta")) return { data: loadEta };
    if (url.endsWith("/trips/trip-1/eta")) return { data: tripEta };
    if (url.endsWith("/loads/101/exceptions")) return { data: loadExceptions };
    return { data: {} };
  },
} as any;

const authProvider = {
  login: async () => ({ success: true }),
  logout: async () => ({ success: true }),
  check: async () => ({ authenticated: true }),
  onError: async () => ({}),
  getIdentity: async () => ({ id: "user-1", employeeId: "emp-1", tenantKey: "tenant-e2e", tenantName: "Vận tải E2E", role, roles: [role] }),
  getPermissions: async () => [role],
};

/** ADMIN thấy mọi thứ; DRIVER không có quyền tài chính và chuyến xe (kiểm tra ẩn tab theo quyền). */
const accessControlProvider = {
  can: async ({ resource }: { resource?: string }) => ({
    can: role === "ADMIN" || !["shipment-costs", "accessorials", "profitability", "rates", "trips", "invoices"].includes(resource ?? ""),
  }),
};

createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <AntdApp>
          <MemoryRouter initialEntries={["/loads/show/101"]}>
            <Refine
              dataProvider={dataProvider}
              authProvider={authProvider as any}
              routerProvider={routerProvider}
              accessControlProvider={accessControlProvider}
              options={{ disableTelemetry: true, reactQuery: { clientConfig: { defaultOptions: { queries: { retry: false } } } } }}
              resources={[{ name: "loads", list: "/loads", show: "/loads/show/:id", edit: "/loads/edit/:id" }]}
            >
              <Routes>
                <Route path="/loads/show/:id" element={<LoadShow />} />
                <Route path="*" element={<div data-testid="navigated" />} />
              </Routes>
            </Refine>
          </MemoryRouter>
        </AntdApp>
      </ThemeProvider>
    </I18nextProvider>
  </React.StrictMode>,
);
