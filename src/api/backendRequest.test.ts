/**
 * DUP-09 / BIZ-06 / TEST-06: TMS and AI calls run through the real main client.
 * A fake axios adapter stands in for the network.
 */
import { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { approveAiDispatchSuggestion } from "@/api/ai/ai.api";
import { fetchLoad, isEndpointNotFoundError } from "@/api/tms-flow/tmsFlow.api";
import { setLogisticsApiClient } from "@/lib/apiClient";
import { createApiClient } from "@/providers/data-provider/apiClient";

type Reply = { status: number; data: unknown };
let replies: Reply[] = [];
let seen: InternalAxiosRequestConfig[] = [];
let token = "token-1";
const refreshAccessToken = vi.fn(async () => { token = "token-2"; return token; });

const adapter: AxiosAdapter = async (config) => {
  seen.push(config);
  const reply = replies.shift() ?? { status: 200, data: {} };
  const response = { data: reply.data, status: reply.status, statusText: "", headers: {}, config };
  if (reply.status >= 400) {
    throw new AxiosError("Request failed", String(reply.status), config, undefined, response);
  }
  return response;
};

beforeEach(() => {
  replies = []; seen = []; token = "token-1"; refreshAccessToken.mockClear();
  setLogisticsApiClient(createApiClient({
    runtimeConfig: { apiBaseUrl: "https://api.example.test", healthPath: "/api/health", requestTimeoutMs: 5000 },
    tokenProvider: { getAccessToken: () => token, refreshAccessToken },
    adapter,
  }));
});

const header = (config: InternalAxiosRequestConfig, name: string) => AxiosHeaders.from(config.headers).get(name);

describe("TMS and AI calls use the main client", () => {
  it("sends the session token, a request id and the configured base URL", async () => {
    replies = [{ status: 200, data: { success: true, data: { id: "load-1" } } }];
    await expect(fetchLoad("load-1")).resolves.toEqual({ id: "load-1" });
    expect(seen[0]?.baseURL).toBe("https://api.example.test");
    expect(header(seen[0]!, "Authorization")).toBe("Bearer token-1");
    expect(header(seen[0]!, "X-Request-Id")).toEqual(expect.any(String));
  });

  it("refreshes the token once on 401 and replays the request", async () => {
    replies = [{ status: 401, data: {} }, { status: 200, data: { data: { id: "load-1" } } }];
    await expect(fetchLoad("load-1")).resolves.toEqual({ id: "load-1" });
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(header(seen[1]!, "Authorization")).toBe("Bearer token-2");
  });

  it("still recognises a missing optional route (404)", async () => {
    replies = [{ status: 404, data: { message: "Not found" } }];
    const error = await fetchLoad("load-1").catch((cause: unknown) => cause);
    expect(isEndpointNotFoundError(error)).toBe(true);
  });

  it("passes the 409 conflict body of an AI approval to the caller", async () => {
    const conflict = { code: "DECISION_STALE", message: "Refresh suggestions" };
    replies = [{ status: 409, data: conflict }];
    await expect(approveAiDispatchSuggestion("load-1", "decision-1")).rejects.toEqual(conflict);
  });
});
