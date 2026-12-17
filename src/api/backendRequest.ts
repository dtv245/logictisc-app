import { getAuthHeaders } from "@/api/ai/ai.api";
import { resolveApiBaseUrl } from "@/config/apiBaseUrl";

/**
 * Config for direct axios calls to the backend: the shared base URL from
 * VITE_API_BASE_URL (see config/apiBaseUrl.ts) plus the bearer token. Without
 * baseURL a relative "/api/..." path hits the static frontend host, which
 * answers with index.html instead of JSON.
 */
export function backendRequestConfig(): { baseURL: string; headers: Record<string, string> } {
  return { baseURL: resolveApiBaseUrl(), headers: getAuthHeaders() };
}
