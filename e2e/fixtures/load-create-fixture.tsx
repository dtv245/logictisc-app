/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Fixture trình duyệt cho wizard tạo Load. Dữ liệu Refine là giả lập trong trang;
 * báo giá POST /api/rating/quote được Playwright chặn bằng page.route (xem load-create-wizard.spec.ts).
 * Payload tạo Load được lưu vào window.__createdLoadPayload để spec kiểm tra.
 */
import React from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import { Refine } from "@refinedev/core";
import routerProvider from "@refinedev/react-router-v6";
import { App as AntdApp, ConfigProvider } from "antd";

import { setLogisticsApiClient } from "../../src/lib/apiClient";
import { initializeAppI18n } from "../../src/locales";
import { createApiClient } from "../../src/providers/data-provider/apiClient";
import "@/styles/global.scss";
import { LoadCreate } from "../../src/pages/loads/create";

const i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });

// Client thật (interceptor tách envelope), trỏ về cùng origin để Playwright chặn bằng page.route.
setLogisticsApiClient(createApiClient({
  runtimeConfig: { apiBaseUrl: window.location.origin, healthPath: "/api/health", requestTimeoutMs: 10000 },
  tokenProvider: {
    getAccessToken: async () => "e2e-token",
    refreshAccessToken: async () => "e2e-token",
    onRefreshFailure: () => undefined,
  },
} as any));

const customer = {
  id: "cust-1", name: "Công ty TNHH Minh Phát", phone: "0281234567", email: "kt@minhphat.test",
  taxId: "0312345678", addressLine1: "12 Nguyễn Huệ", addressCity: "Hồ Chí Minh", status: "active",
};

const dataProvider = {
  getList: async ({ resource }: { resource: string }) =>
    resource === "customers" ? { data: [customer], total: 1 } : { data: [], total: 0 },
  getOne: async ({ resource, id }: { resource: string; id: string }) =>
    ({ data: resource === "customers" ? customer : ({ id } as any) }),
  getMany: async ({ resource }: { resource: string }) => ({ data: resource === "customers" ? [customer] : [] }),
  create: async ({ resource, variables }: { resource: string; variables: Record<string, unknown> }) => {
    (window as any).__createdLoadPayload = variables;
    return { data: { id: "load-new", number: 1001, ...variables, status: "DRAFT", resource } as any };
  },
  update: async () => ({ data: {} as any }),
  deleteOne: async () => ({ data: {} as any }),
  getApiUrl: () => "/api",
  custom: async ({ url, method, payload }: { url: string; method: string; payload?: { items?: Record<string, unknown>[] } }) => {
    const calls = ((window as any).__customCalls ??= []) as unknown[];
    calls.push({ url, method, payload });
    if (method === "put" && url.endsWith("/items")) {
      const items = (payload?.items ?? []).map((item, index) => ({ id: `item-${index + 1}`, lineNo: index + 1, ...item }));
      return { data: { loadId: "load-new", items, totalWeightLbs: null, totalVolumeCuft: null, loadWeightLbs: null, loadVolumeCuft: null } };
    }
    return { data: {} };
  },
} as any;

const authProvider = {
  login: async () => ({ success: true }),
  logout: async () => ({ success: true }),
  check: async () => ({ authenticated: true }),
  onError: async () => ({}),
  getIdentity: async () => ({ id: "user-1", employeeId: "emp-1", tenantKey: "tenant-e2e", tenantName: "Vận tải E2E", role: "ADMIN", roles: ["ADMIN"] }),
  getPermissions: async () => ["ADMIN"],
};

createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <I18nextProvider i18n={i18n}>
      <ConfigProvider>
        <AntdApp>
          <MemoryRouter initialEntries={["/loads/create"]}>
            <Refine
              dataProvider={dataProvider}
              authProvider={authProvider as any}
              routerProvider={routerProvider}
              accessControlProvider={{ can: async () => ({ can: true }) }}
              options={{ disableTelemetry: true, reactQuery: { clientConfig: { defaultOptions: { queries: { retry: false } } } } }}
              resources={[{ name: "loads", list: "/loads", create: "/loads/create", show: "/loads/show/:id" }, { name: "customers" }]}
            >
              <Routes>
                <Route path="/loads/create" element={<LoadCreate />} />
                <Route path="*" element={<div data-testid="navigated" />} />
              </Routes>
            </Refine>
          </MemoryRouter>
        </AntdApp>
      </ConfigProvider>
    </I18nextProvider>
  </React.StrictMode>,
);
