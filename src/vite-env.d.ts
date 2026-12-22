/// <reference types="vite/client" />

// Every VITE_* variable the app reads. Read them through `env` in
// src/config/env.ts (the backend address through src/config/apiBaseUrl.ts),
// never with import.meta.env directly. Meanings are in .env.example.
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_LARK_LOGIN_URL?: string;
  readonly VITE_APP_NAME?: string;
  readonly VITE_MAPBOX_ACCESS_TOKEN?: string;
  readonly VITE_MAPBOX_STYLE_URL?: string;
  readonly VITE_ROUTING_API_URL?: string;
  readonly VITE_GEOCODE_API_URL?: string;
  readonly VITE_VEHICLE_3D?: "true" | "false";
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
