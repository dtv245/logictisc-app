/* eslint-disable @typescript-eslint/no-explicit-any */
import "@vitejs/plugin-react/preamble";
import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import { Refine } from "@refinedev/core";
import routerProvider from "@refinedev/react-router-v6";
import { App as AntdApp } from "antd";

import { initializeAppI18n } from "../../src/locales";
import { ThemeProvider } from "../../src/components/layout/ThemeProvider";
import { AppLayout } from "../../src/components/layout/AppLayout";
import { TripList } from "../../src/pages/trips/list";
import "@fontsource-variable/inter";
import "../../src/styles/global.scss";
import "../../src/styles/app.scss";

const i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });

const tripA = {
  id: "11111111-1111-4111-8111-111111111111",
  number: 4001,
  name: "Bắc Nam",
  status: "IN_PROGRESS",
  totalDistance: 750,
  actualDistanceMiles: 310,
  emptyMiles: 12,
  truckId: "truck-1",
  truckNumber: "TRK-99",
  dispatchedAt: "2026-11-14T02:00:00Z",
};
const tripB = {
  id: "22222222-2222-4222-8222-222222222222",
  number: 4002,
  name: "Miền Trung",
  status: "PLANNED",
  totalDistance: 420,
  truckId: "truck-2",
  truckNumber: "TRK-12",
};
const stops = [
  {
    id: "s1",
    tripId: tripA.id,
    loadId: "load-1",
    order: 1,
    type: "PICKUP",
    status: "DEPARTED",
    addressCity: "Hồ Chí Minh",
    latitude: 10.762622,
    longitude: 106.660172,
  },
  {
    id: "s2",
    tripId: tripA.id,
    loadId: "load-2",
    order: 2,
    type: "DELIVERY",
    status: "PENDING",
    addressCity: "Hà Nội",
    appointmentEnd: "2026-11-15T08:00:00Z",
    latitude: 21.028511,
    longitude: 105.804817,
  },
];

const truck = {
  id: "truck-1",
  number: "TRK-99",
  licensePlate: "51C-000.00",
  status: "IN_USE",
  currentLocationLatitude: 16.054407,
  currentLocationLongitude: 108.202164,
};
const eta = {
  tripId: tripA.id,
  tripStatus: "IN_PROGRESS",
  computedAt: "2026-11-14T06:00:00Z",
  serviceMinutesPerStop: 0,
  limitations: ["SERVICE_TIME_NOT_MODELLED"],
  stops: [
    {
      stopId: "s2",
      type: "DELIVERY",
      order: 2,
      status: "PENDING",
      etaSource: "ROUTED",
      eta: "2026-11-15T08:35:00Z",
      lateMinutes: 35,
    },
  ],
};
const drivers = [
  { id: "a1", tripId: tripA.id, driverId: "d1", driverName: "Tài xế mẫu", assignmentType: "PRIMARY", isActive: true },
];

const authProvider = {
  check: async () => ({ authenticated: true }),
  getIdentity: async () => ({
    id: "e2e-office-user",
    name: "Nhân viên kiểm thử",
    email: "trips-fixture@example.invalid",
    tenantKey: "e2e-tenant",
    tenantName: "Tenant kiểm thử",
    tenantId: "e2e-tenant",
    roles: ["ADMIN"],
    permissions: [],
    tenants: [{ id: "e2e-tenant", tenantKey: "e2e-tenant", tenantName: "Tenant kiểm thử" }],
  }),
  getPermissions: async () => ["ADMIN"],
  login: async () => ({ success: true }),
  logout: async () => ({ success: true }),
  onError: async (error: unknown) => ({ error }),
};

const dataProvider = {
  // `/trips` là bảng phân trang; `?truck=` đến dưới dạng filter `truckId`.
  getList: async ({ resource, filters }: { resource: string; filters?: Array<{ field?: string; value?: unknown }> }) => {
    if (resource !== "trips") return { data: [], total: 0 };
    const truckId = filters?.find((filter) => filter.field === "truckId")?.value;
    const data = [tripA, tripB].filter((trip) => !truckId || trip.truckId === truckId);
    return { data, total: data.length };
  },
  getOne: async ({ id, resource }: { id: string; resource: string }) => ({
    data: resource === "trucks" ? truck : id === tripB.id ? tripB : tripA,
  }),
  getMany: async () => ({ data: [] }),
  create: async () => ({ data: {} }),
  update: async () => ({ data: {} }),
  deleteOne: async () => ({ data: {} }),
  getApiUrl: () => "/api",
  custom: async ({ url }: { url: string }) => {
    if (url.endsWith("/stops")) return { data: stops };
    if (url.endsWith("/eta")) return { data: eta };
    if (url.endsWith("/drivers")) return { data: drivers };
    return { data: {} };
  },
} as any;

const root = createRoot(document.getElementById("root") as HTMLElement);
root.render(
  <React.StrictMode>
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <AntdApp>
          <BrowserRouter>
            <Refine
              authProvider={authProvider as any}
              dataProvider={dataProvider}
              routerProvider={routerProvider}
              options={{
                disableTelemetry: true,
                reactQuery: { clientConfig: { defaultOptions: { queries: { retry: false } } } },
              }}
              resources={[{ name: "trips", list: "/trips", show: "/trips/show/:id", edit: "/trips/edit/:id" }]}
            >
              <Routes>
                <Route element={<AppLayout />}>
                  <Route path="/trips" element={<TripList />} />
                  <Route
                    path="/blank"
                    element={
                      <div style={{ padding: 24 }}>
                        <Link id="back-to-trips" to="/trips?trip=11111111-1111-4111-8111-111111111111">
                          Quay lại chuyến
                        </Link>
                      </div>
                    }
                  />
                </Route>
              </Routes>
              <div style={{ position: "fixed", right: 4, bottom: 4, zIndex: 9999 }}>
                <Link id="go-blank" to="/blank">blank</Link>
              </div>
            </Refine>
          </BrowserRouter>
        </AntdApp>
      </ThemeProvider>
    </I18nextProvider>
  </React.StrictMode>,
);
