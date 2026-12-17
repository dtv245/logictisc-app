/**
 * The one place that decides which backend the browser talks to.
 *
 * Source: `VITE_API_BASE_URL` in `.env` (or the host's build environment),
 * set to the backend origin, e.g. `https://logictics-api.onrender.com`.
 * A trailing `/api` is accepted and stripped, because every request path
 * in the app already starts with `/api/...`.
 *
 * During `npm run dev` vite.config.ts hides this variable from the bundle and
 * proxies `/api` to it instead, so the browser stays same-origin (no CORS).
 * When the variable is empty the app also falls back to same-origin.
 */

/** Strips trailing slashes and a trailing `/api` segment. */
export function normalizeBackendOrigin(value: string): string {
  return value.trim().replace(/\/+$/, "").replace(/\/api$/i, "").replace(/\/+$/, "");
}

function readEnvApiBaseUrl(): string | undefined {
  const raw: unknown = import.meta.env?.VITE_API_BASE_URL;
  if (typeof raw !== "string") return undefined;
  const origin = normalizeBackendOrigin(raw);
  return origin || undefined;
}

/** Backend origin without `/api`; append paths such as `/api/health` to it. */
export function resolveApiBaseUrl(): string {
  return readEnvApiBaseUrl() ?? normalizeBackendOrigin(globalThis.location?.origin ?? "");
}

/** Lark login entry point; `VITE_LARK_LOGIN_URL` overrides it when the provider lives elsewhere. */
export function resolveLarkLoginUrl(apiBaseUrl: string = resolveApiBaseUrl()): string {
  const override: unknown = import.meta.env?.VITE_LARK_LOGIN_URL;
  if (typeof override === "string" && override.trim()) return override.trim();
  return `${apiBaseUrl}/api/auth/lark/login`;
}
