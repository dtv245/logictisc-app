/**
 * The one module that reads and validates the browser's `VITE_*` variables.
 * Code must import `env` from here instead of reading `import.meta.env.VITE_*`.
 *
 * Exception: the backend address (`VITE_API_BASE_URL`, `VITE_LARK_LOGIN_URL`)
 * lives in apiBaseUrl.ts, because vite.config.ts rewrites that exact
 * expression in dev to force the `/api` proxy. Reading it through this object
 * would bypass the rewrite.
 *
 * Every variable is listed, with its meaning, in `.env.example`.
 */

import { z } from "zod";

/** Empty strings in `.env` mean "not set", so defaults still apply. */
const optionalText = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().optional(),
);

const envSchema = z.object({
  VITE_APP_NAME: optionalText,
  /** Public Mapbox token (`pk.*`); never a secret `sk.*` token. */
  VITE_MAPBOX_ACCESS_TOKEN: optionalText,
  VITE_MAPBOX_STYLE_URL: optionalText.transform((value) => value ?? "mapbox://styles/mapbox/light-v11"),
  VITE_ROUTING_API_URL: optionalText.transform(
    (value) => value ?? "https://router.project-osrm.org/route/v1/driving",
  ),
  VITE_GEOCODE_API_URL: optionalText.transform((value) => value ?? "https://photon.komoot.io/api"),
  VITE_VEHICLE_3D: z
    .preprocess((value) => (value === "" ? undefined : value), z.enum(["true", "false"]).default("false"))
    .transform((value) => value === "true"),
});

const parsedEnv = envSchema.safeParse(import.meta.env);

if (!parsedEnv.success) {
  // Fail fast trước khi render để lỗi deployment hiển thị đúng biến cấu hình,
  // thay vì phát sinh thành lỗi mạng khó truy vết ở một màn hình bất kỳ.
  const details = parsedEnv.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");

  throw new Error(`Cấu hình môi trường không hợp lệ: ${details}`);
}

export const env = {
  appName: parsedEnv.data.VITE_APP_NAME ?? "Logistics",
  /** True when VITE_APP_NAME is set; it then wins over runtime-config.json. */
  appNameFromEnv: parsedEnv.data.VITE_APP_NAME !== undefined,
  mapboxAccessToken: parsedEnv.data.VITE_MAPBOX_ACCESS_TOKEN,
  mapboxStyleUrl: parsedEnv.data.VITE_MAPBOX_STYLE_URL,
  routingApiUrl: parsedEnv.data.VITE_ROUTING_API_URL,
  geocodeApiUrl: parsedEnv.data.VITE_GEOCODE_API_URL,
  vehicle3d: parsedEnv.data.VITE_VEHICLE_3D,
} as const;
