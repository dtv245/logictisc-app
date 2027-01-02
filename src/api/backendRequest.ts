/**
 * DUP-09 / BIZ-06: TMS and AI calls share the app's main HTTP client, so they get its
 * base URL, timeout, X-Request-Id, bearer token and one 401 refresh-and-replay.
 * `raw` keeps the backend body untouched because these modules unwrap envelopes themselves.
 */
import type { AxiosRequestConfig } from "axios";
import { getLogisticsApiClient } from "@/lib/apiClient";
import { ApiHttpError } from "@/lib/httpError";

const raw = (config: AxiosRequestConfig = {}): AxiosRequestConfig => ({
  ...config,
  logistics: { ...config.logistics, responseMode: "raw" },
});

export const backendHttp = {
  delete: (url: string, config?: AxiosRequestConfig) =>
    getLogisticsApiClient().instance.delete(url, raw(config)),
  get: (url: string, config?: AxiosRequestConfig) =>
    getLogisticsApiClient().instance.get(url, raw(config)),
  post: (url: string, data?: unknown, config?: AxiosRequestConfig) =>
    getLogisticsApiClient().instance.post(url, data, raw(config)),
  put: (url: string, data?: unknown, config?: AxiosRequestConfig) =>
    getLogisticsApiClient().instance.put(url, data, raw(config)),
};

/** The main client wraps transport failures in ApiHttpError; this returns the original error. */
export const transportError = (error: unknown): unknown =>
  error instanceof ApiHttpError && error.cause !== undefined ? error.cause : error;
