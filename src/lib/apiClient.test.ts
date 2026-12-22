import { beforeEach, describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/providers/data-provider/apiClient";
import type { LogisticsApiClient } from "@/types/apiClient.types";

const createClient = (): LogisticsApiClient =>
  createApiClient({
    runtimeConfig: {
      apiBaseUrl: "http://localhost:8080/api",
      healthPath: "/api/health",
      requestTimeoutMs: 1000,
    },
    tokenProvider: {
      getAccessToken: () => "test-token",
      refreshAccessToken: async () => "test-token",
    },
  });

const loadHolder = async () => {
  vi.resetModules();
  return import("@/lib/apiClient");
};

beforeEach(() => {
  vi.resetModules();
});

describe("logistics API client holder", () => {
  it("throws a named error when read before initialization", async () => {
    const { getLogisticsApiClient } = await loadHolder();

    expect(() => getLogisticsApiClient()).toThrowError(
      /AI_DISPATCH_API_CLIENT_NOT_READY/,
    );
  });

  it("returns the exact client that was registered", async () => {
    const { getLogisticsApiClient, setLogisticsApiClient } = await loadHolder();
    const client = createClient();

    setLogisticsApiClient(client);

    expect(getLogisticsApiClient()).toBe(client);
    expect(getLogisticsApiClient().instance).toBe(client.instance);
  });

  it("accepts the same client more than once without replacing it", async () => {
    const { getLogisticsApiClient, setLogisticsApiClient } = await loadHolder();
    const client = createClient();

    setLogisticsApiClient(client);
    setLogisticsApiClient(client);

    expect(getLogisticsApiClient()).toBe(client);
  });

  it("replaces the client when a new one is registered", async () => {
    const { getLogisticsApiClient, setLogisticsApiClient } = await loadHolder();
    const first = createClient();
    const second = createClient();

    setLogisticsApiClient(first);
    setLogisticsApiClient(second);

    expect(getLogisticsApiClient()).toBe(second);
    expect(getLogisticsApiClient()).not.toBe(first);
  });
});
