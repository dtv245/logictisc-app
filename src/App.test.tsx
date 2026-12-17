/**
 * Verifies the application provider composition with the real bootstrap gate.
 */

import { type HealthProbeResult } from "@/config/healthProbe";
import { type RuntimeConfig } from "@/config/types";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { initializeAppI18n } from "@/locales";
import { App } from "@/App";

const config: RuntimeConfig = {
  apiBaseUrl: "https://api.example.test",
  appName: "Logistics TMS",
  defaultLocale: "en",
  environment: "test",
  featureFlags: {},
  identityBaseUrl: "https://identity.example.test",
  oauth: {
    audience: "logisticsx.api",
    clientId: "spa",
    clockSkewSeconds: 60,
    issuer: "https://identity.example.test",
    jwksUri: "https://identity.example.test/jwks",
    postLogoutRedirectUri: "https://app.example.test/login",
    redirectUri: "https://app.example.test/auth/callback",
    scopes: ["openid"],
  },
  requestTimeoutMs: 15_000,
};

const readyHealth: HealthProbeResult = {
  health: {
    application: "logicstic",
    database: "enabled",
    profiles: "test",
    status: "UP",
  },
  kind: "healthy",
  requestId: "request-app",
};

describe("App", () => {
  it("switches from the fallback locale and redirects to login when navigating to root", async () => {
    window.history.pushState({}, "", "/");
    const i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });

    render(
      <App
        i18n={i18n}
        loadConfig={vi.fn(async () => config)}
        probeApiHealth={vi.fn(async () => readyHealth)}
      />,
    );

    expect(
      await screen.findByRole("button", {
        name: "Sign in with Lark",
      }),
    ).toBeInTheDocument();
    expect(i18n.language).toBe("en");
    expect(document.documentElement.lang).toBe("en");
  });

  it("renders ready diagnostics when visiting /diagnostics directly", async () => {
    window.history.pushState({}, "", "/diagnostics");
    const i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });

    render(
      <App
        i18n={i18n}
        loadConfig={vi.fn(async () => config)}
        probeApiHealth={vi.fn(async () => readyHealth)}
      />,
    );

    expect(
      await screen.findByRole("heading", {
        name: "System diagnostics",
      }),
    ).toBeInTheDocument();
    expect(i18n.language).toBe("en");
    expect(document.documentElement.lang).toBe("en");
  });
});
