import { afterEach, describe, expect, it, vi } from "vitest";

import { normalizeBackendOrigin, resolveApiBaseUrl, resolveLarkLoginUrl } from "@/config/apiBaseUrl";

describe("apiBaseUrl", () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ["https://logictics-api.onrender.com", "https://logictics-api.onrender.com"],
    ["https://logictics-api.onrender.com/", "https://logictics-api.onrender.com"],
    ["https://logictics-api.onrender.com/api", "https://logictics-api.onrender.com"],
    [" http://localhost:8080/api/ ", "http://localhost:8080"],
  ])("normalizes %s to the backend origin", (input, expected) => {
    expect(normalizeBackendOrigin(input)).toBe(expected);
  });

  it("uses VITE_API_BASE_URL when it is set", () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://logictics-api.onrender.com/api");
    expect(resolveApiBaseUrl()).toBe("https://logictics-api.onrender.com");
  });

  it("falls back to the page origin when VITE_API_BASE_URL is empty (dev proxy)", () => {
    vi.stubEnv("VITE_API_BASE_URL", "");
    expect(resolveApiBaseUrl()).toBe(window.location.origin);
  });

  it("derives the Lark login URL from the same backend unless overridden", () => {
    vi.stubEnv("VITE_LARK_LOGIN_URL", "");
    expect(resolveLarkLoginUrl("https://api.test")).toBe("https://api.test/api/auth/lark/login");
    vi.stubEnv("VITE_LARK_LOGIN_URL", "https://sso.test/login");
    expect(resolveLarkLoginUrl("https://api.test")).toBe("https://sso.test/login");
  });
});
