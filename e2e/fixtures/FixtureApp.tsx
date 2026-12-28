/**
 * Cả app với router, phân quyền và lớp gọi API thật; chỉ phần đăng nhập là giả.
 * Vai trò, ngôn ngữ, cờ tính năng và dữ liệu mẫu của các màn chưa có API lấy từ `window.appFixture`, do bài kiểm thử đặt trước khi tải trang.
 */
import { Refine, type AuthProvider } from "@refinedev/core";
import routerProvider from "@refinedev/react-router-v6";
import { App as AntdApp } from "antd";
import { I18nextProvider } from "react-i18next";
import { BrowserRouter } from "react-router-dom";

import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { setLogisticsApiClient } from "@/lib/apiClient";
import { initializeAppI18n } from "@/locales";
import { createAccessControlProvider } from "@/providers/access-control-provider";
import { normalizeJwtRoles } from "@/providers/access-control-provider/jwtRoles";
import { createLogisticsDataProvider } from "@/providers/data-provider";
import { createApiClient } from "@/providers/data-provider/apiClient";
import { useAntdNotificationProvider } from "@/providers/notification-provider";
import { createFoundationResources, foundationApiResources, foundationResourcePageRoutes } from "@/resources/apiResources";
import { AppRouter } from "@/router/AppRouter";
import { DriverTripSourceContext } from "@/hooks/driver-trip/driverTripSource";
import { LarkSettingsSourceContext } from "@/hooks/lark/larkSettingsSource";
import { RuntimeConfigContext } from "@/config/runtimeConfigContext";
import type { RuntimeConfig } from "@/config/types";

import { createDriverTripSample } from "./driverTripSample";
import { createLarkSettingsSample } from "./larkSettingsSample";
import { createRefineI18nProvider } from "@/providers/i18n-provider";

interface FixtureOptions {
  flags?: string[];
  locale?: string;
  roles?: string[];
  samples?: boolean;
  signedOut?: boolean;
}
const { flags = [], locale = "vi", roles = ["ADMIN"], samples = false, signedOut = false } =
  (window as { appFixture?: FixtureOptions }).appFixture ?? {};
const runtimeConfig = { featureFlags: Object.fromEntries(flags.map((flag) => [flag, true])) } as unknown as RuntimeConfig;
const driverTrip = samples ? createDriverTripSample() : null;
const larkSettings = samples ? createLarkSettingsSample() : null;

const apiClient = createApiClient({
  runtimeConfig: { apiBaseUrl: window.location.origin, healthPath: "/api/health", requestTimeoutMs: 5000 },
  tokenProvider: { getAccessToken: async () => null, refreshAccessToken: async () => null },
});
setLogisticsApiClient(apiClient);

const tenant = { id: "e2e-tenant", tenantKey: "e2e-tenant", tenantName: "Tenant kiểm thử" };
const authProvider: AuthProvider = {
  check: async () => (signedOut ? { authenticated: false, redirectTo: "/login" } : { authenticated: true }),
  getIdentity: async () => ({
    id: "e2e-user", openId: "e2e-user", name: "Lê Thị Lan", email: "fixture@example.invalid",
    employeeId: "e2e-employee", tenantId: tenant.id, tenantKey: tenant.tenantKey, tenantName: tenant.tenantName, tenants: [tenant],
    roles, permissions: [],
  }),
  login: async () => ({ success: true }),
  logout: async () => ({ success: true }),
  onError: async () => ({}),
};
const accessControlProvider = createAccessControlProvider({ getJwtRoles: async () => normalizeJwtRoles(null, roles) });
const dataProvider = createLogisticsDataProvider({ apiClient, resources: foundationApiResources });
const i18n = await initializeAppI18n({ locale, fallbackLocale: "en" });
const resources = createFoundationResources(i18n.t);
const i18nProvider = createRefineI18nProvider({
  changeLanguage: (next) => i18n.changeLanguage(next),
  getLanguage: () => i18n.language,
  translate: (key, options) => i18n.t(key, options),
});

const Runtime = () => (
  <Refine
    accessControlProvider={accessControlProvider}
    authProvider={authProvider}
    dataProvider={dataProvider}
    i18nProvider={i18nProvider}
    notificationProvider={useAntdNotificationProvider()}
    options={{
      disableTelemetry: true,
      reactQuery: { clientConfig: { defaultOptions: { queries: { refetchOnWindowFocus: false, retry: false } } } },
      syncWithLocation: true,
    }}
    resources={resources}
    routerProvider={routerProvider}
  >
    <AppRouter resourcePageRoutes={foundationResourcePageRoutes} />
  </Refine>
);

export const FixtureApp = () => (
  <RuntimeConfigContext.Provider value={runtimeConfig}>
    <DriverTripSourceContext.Provider value={driverTrip}>
      <LarkSettingsSourceContext.Provider value={larkSettings}>
        <I18nextProvider i18n={i18n}>
          <ThemeProvider>
            <AntdApp notification={{ top: 64 }}>
              <BrowserRouter>
                <Runtime />
              </BrowserRouter>
            </AntdApp>
          </ThemeProvider>
        </I18nextProvider>
      </LarkSettingsSourceContext.Provider>
    </DriverTripSourceContext.Provider>
  </RuntimeConfigContext.Provider>
);
