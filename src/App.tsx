/**
 * Composes application-wide UI providers and the authenticated Refine runtime
 * after config and health gates have succeeded.
 *
 * The runtime services are scoped to one validated deployment configuration
 * and are recreated only when that configuration changes.
 */

import { Refine } from "@refinedev/core";
import routerProvider from "@refinedev/react-router-v6";
import { App as AntdApp, theme as antdTheme } from "antd";
import type { i18n } from "i18next";
import { useMemo } from "react";
import { I18nextProvider, useTranslation } from "react-i18next";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CustomerLandingPage } from "@/pages/customer/CustomerLandingPage";

import { AntdLocaleProvider } from "@/components/layout/AntdLocaleProvider";
import { AppBootstrap, type AppBootstrapProps } from "@/components/layout/AppBootstrap";
import { resolveLarkLoginUrl } from "@/config/apiBaseUrl";
import {
  createFoundationResources,
  foundationApiResources,
  foundationResourcePageRoutes,
} from "@/resources/apiResources";
import { type ReadyBootstrapState } from "@/pages/diagnostics/DiagnosticsPage";
import { AppRouter } from "@/router/AppRouter";
import { createApiClient } from "@/providers/data-provider/apiClient";
import { createAccessControlProvider } from "@/providers/access-control-provider";
import { createLogisticsDataProvider } from "@/providers/data-provider";
import {
  browserLocationAdapter,
  createAuthProvider,
} from "@/providers/auth-provider";
import { createCurrentUserLoader } from "@/providers/auth-provider/currentUser";
import { createRefineI18nProvider } from "@/providers/i18n-provider";
import { createRemoteJwkAccessTokenVerifier } from "@/providers/auth-provider/jwtVerifier";
import { useAntdNotificationProvider } from "@/providers/notification-provider";
import { createBrowserOidcGateway } from "@/providers/auth-provider/oidcGateway";
import { createLarkGateway } from "@/providers/auth-provider/larkGateway";
import { queryRetryDelay } from "@/utils/retryPolicy";
import { isClientError } from "@/utils/isClientError";
import { setLogisticsApiClient } from "@/lib/apiClient";
import { AuthSessionManager } from "@/providers/auth-provider/sessionManager";
import { useEffect, useState, type ReactNode } from "react";

const THEME_STORAGE_KEY = "logistics_theme";

function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(() => {
    try { return window.localStorage.getItem(THEME_STORAGE_KEY) === "dark"; }
    catch { return false; }
  });
  const theme = useMemo(() => ({
    algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      colorPrimary: dark ? "#a5b4fc" : "#4f46e5",
      colorPrimaryHover: dark ? "#c7d2fe" : "#4338ca",
      colorPrimaryActive: dark ? "#818cf8" : "#3730a3",
      colorPrimaryBg: dark ? "#262b52" : "#eef2ff",
      colorPrimaryBgHover: dark ? "#303a6e" : "#e0e7ff",
      colorTextLightSolid: dark ? "#0b1220" : "#ffffff",
      colorSuccess: dark ? "#34d399" : "#16a34a",
      colorWarning: dark ? "#fbbf24" : "#d97706",
      colorError: dark ? "#fb7185" : "#dc2626",
      colorInfo: dark ? "#38bdf8" : "#0284c7",
      colorBgLayout: dark ? "#0b1220" : "#f6f8fb",
      colorBgContainer: dark ? "#111a2e" : "#ffffff",
      colorBgElevated: dark ? "#172238" : "#ffffff",
      colorBorder: dark ? "#22304a" : "#e2e8f0",
      colorBorderSecondary: dark ? "#293852" : "#e8edf5",
      colorText: dark ? "#f1f5f9" : "#0f172a",
      colorTextSecondary: dark ? "#cbd5e1" : "#475569",
      colorTextTertiary: dark ? "#94a3b8" : "#64748b",
      colorTextQuaternary: dark ? "#64748b" : "#94a3b8",
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      borderRadius: 10,
      borderRadiusLG: 16,
      borderRadiusSM: 8,
      controlHeight: 40,
      motionEaseOut: "cubic-bezier(0.22, 1, 0.36, 1)",
    },
    components: {
      Layout: {
        bodyBg: dark ? "#0b1220" : "#f6f8fb",
        headerBg: dark ? "#111a2e" : "#ffffff",
        siderBg: dark ? "#111a2e" : "#ffffff",
      },
      Card: { borderRadiusLG: 16 },
    },
  }), [dark]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    try { window.localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light"); } catch { /* storage may be disabled */ }
  }, [dark]);
  useEffect(() => {
    const onChange = (event: Event) => setDark((event as CustomEvent<boolean>).detail);
    window.addEventListener("app-theme-change", onChange);
    return () => window.removeEventListener("app-theme-change", onChange);
  }, []);
  return (
    <AntdLocaleProvider theme={theme}>
      <div className="app-theme-root">{children}</div>
    </AntdLocaleProvider>
  );
}

export interface AppProps
  extends Omit<AppBootstrapProps, "renderReady"> {
  i18n: i18n;
}

export function App({
  i18n,
  loadConfig,
  probeApiHealth,
}: AppProps) {
  return (
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <AntdApp>
          <BrowserRouter
            basename={import.meta.env.BASE_URL}
            future={{ v7_relativeSplatPath: true, v7_startTransition: true }}
          >
            <Routes>
              <Route path="/customer/*" element={<CustomerLandingPage />} />
              <Route
                path="*"
                element={
                  <AppBootstrap
                    {...(loadConfig ? { loadConfig } : {})}
                    {...(probeApiHealth ? { probeApiHealth } : {})}
                    renderReady={(state) => <RuntimeApplication state={state} />}
                  />
                }
              />
            </Routes>
          </BrowserRouter>
        </AntdApp>
      </ThemeProvider>
    </I18nextProvider>
  );
}

export interface RuntimeApplicationProps {
  state: ReadyBootstrapState;
}

export function RuntimeApplication({
  state,
}: RuntimeApplicationProps) {
  const notificationProvider = useAntdNotificationProvider();
  const { i18n, t } = useTranslation();

  // Provider objects own session/refresh state, so they must be recreated only
  // when deployment runtime configuration changes.
  const runtime = useMemo(() => {
    // Mọi thành phần auth dùng chung một bộ giá trị đã qua bootstrap validation;
    // tránh trường hợp verifier, OIDC client và API client đọc lệch cấu hình.
    const authSettings = {
      authority: state.config.identityBaseUrl,
      issuer: state.config.oauth.issuer,
      jwksUri: state.config.oauth.jwksUri,
      clientId: state.config.oauth.clientId,
      redirectUri: state.config.oauth.redirectUri,
      postLogoutRedirectUri:
        state.config.oauth.postLogoutRedirectUri,
      scopes: state.config.oauth.scopes,
      refreshSkewSeconds: state.config.oauth.clockSkewSeconds,
      clockToleranceSeconds: state.config.oauth.clockSkewSeconds,
    };
    const sessions = new AuthSessionManager({
      oidc: createBrowserOidcGateway(authSettings),
      lark: createLarkGateway({
        loginUrl: resolveLarkLoginUrl(state.config.apiBaseUrl),
        callbackUrl: `${state.config.apiBaseUrl}/api/auth/lark/callback`,
      }),
      tokenVerifier: createRemoteJwkAccessTokenVerifier(authSettings),
      refreshSkewSeconds: authSettings.refreshSkewSeconds,
    });
    const tokenProvider = {
      getAccessToken: sessions.getAccessToken,
      refreshAccessToken: sessions.refreshAccessToken,
      onRefreshFailure: sessions.clearSession,
    };
    const apiClient = createApiClient({
      runtimeConfig: {
        apiBaseUrl: state.config.apiBaseUrl,
        healthPath: "/api/health",
        requestTimeoutMs: state.config.requestTimeoutMs,
      },
      tokenProvider,
    });
    setLogisticsApiClient(apiClient);
    const loadIdentity = createCurrentUserLoader({
      apiClient,
      clearSession: async () => {
        await sessions.clearSession();
      },
      onSessionExpired: () => {
        const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        window.location.replace(`/login?returnTo=${encodeURIComponent(returnTo)}`);
      },
    });
    const authProvider = createAuthProvider({
      sessions,
      location: browserLocationAdapter,
      loginPath: "/login",
      loadIdentity,
      apiClient,
      larkLoginUrl: resolveLarkLoginUrl(state.config.apiBaseUrl),
    });

    return {
      download: apiClient.download,
      accessControlProvider: createAccessControlProvider(sessions),
      authProvider,
      dataProvider: createLogisticsDataProvider({
        apiClient,
        resources: foundationApiResources,
      }),
    };
  }, [state.config]);

  // Phải dựng lại khi `t` đổi vì nhãn resource được dịch ngay bên trong factory
  // (`resourceRegistry.ts` ghi đè `meta.label`). Memo để giữ nguyên reference của
  // mảng resource — Refine dùng nó cho menu và router, mảng mới mỗi render sẽ làm
  // toàn bộ menu dựng lại.
  const resources = useMemo(
    () => createFoundationResources(t),
    [t],
  );
  // Refine nhận provider này qua context; object mới mỗi render sẽ khiến mọi
  // component con tiêu thụ i18nProvider render lại dù ngôn ngữ không đổi.
  const i18nProvider = useMemo(
    () =>
      createRefineI18nProvider({
        translate: t,
        changeLanguage: i18n.changeLanguage.bind(i18n),
        getLanguage: () => i18n.language,
      }),
    [i18n, t],
  );

  return (
    <Refine
        accessControlProvider={runtime.accessControlProvider}
        authProvider={runtime.authProvider}
        dataProvider={runtime.dataProvider}
        i18nProvider={i18nProvider}
        notificationProvider={notificationProvider}
        resources={resources}
        routerProvider={routerProvider}
        options={{
          disableTelemetry: true,
          reactQuery: {
            clientConfig: {
              defaultOptions: {
                queries: {
                  retry: (failureCount, error: unknown) => {
                    if (isClientError(error)) {
                      return false;
                    }
                    return failureCount < 2;
                  },
                  refetchOnWindowFocus: false,
                  retryDelay: queryRetryDelay,
                },
              },
            },
          },
          syncWithLocation: true,
        }}
      >
        <AppRouter
          download={runtime.download}
          diagnosticsState={state}
          resourcePageRoutes={foundationResourcePageRoutes}
        />
      </Refine>
  );
}
