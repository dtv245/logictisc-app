import { afterEach, describe, expect, it, vi } from "vitest";

const loadEnv = async () => {
  vi.resetModules();
  return (await import("@/config/env")).env;
};

const UNIFIED_KEYS = [
  "VITE_APP_NAME",
  "VITE_MAPBOX_ACCESS_TOKEN",
  "VITE_MAPBOX_STYLE_URL",
  "VITE_ROUTING_API_URL",
  "VITE_GEOCODE_API_URL",
  "VITE_VEHICLE_3D",
] as const;

describe("env", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("falls back to the documented defaults when variables are absent or empty", async () => {
    for (const key of UNIFIED_KEYS) vi.stubEnv(key, "");

    const env = await loadEnv();

    expect(env).toEqual({
      appName: "Logistics",
      appNameFromEnv: false,
      mapboxAccessToken: undefined,
      mapboxStyleUrl: "mapbox://styles/mapbox/light-v11",
      routingApiUrl: "https://router.project-osrm.org/route/v1/driving",
      geocodeApiUrl: "https://photon.komoot.io/api",
      vehicle3d: false,
    });
  });

  it("reads and trims the configured values", async () => {
    vi.stubEnv("VITE_APP_NAME", "  LogisticsX ");
    vi.stubEnv("VITE_MAPBOX_ACCESS_TOKEN", " pk.test-token ");
    vi.stubEnv("VITE_MAPBOX_STYLE_URL", "mapbox://styles/mapbox/dark-v11");
    vi.stubEnv("VITE_ROUTING_API_URL", "https://osrm.example.test/route/v1/driving");
    vi.stubEnv("VITE_GEOCODE_API_URL", "https://geo.example.test/api");
    vi.stubEnv("VITE_VEHICLE_3D", "true");

    const env = await loadEnv();

    expect(env).toEqual({
      appName: "LogisticsX",
      appNameFromEnv: true,
      mapboxAccessToken: "pk.test-token",
      mapboxStyleUrl: "mapbox://styles/mapbox/dark-v11",
      routingApiUrl: "https://osrm.example.test/route/v1/driving",
      geocodeApiUrl: "https://geo.example.test/api",
      vehicle3d: true,
    });
  });

  it("parses VITE_VEHICLE_3D=false as off", async () => {
    vi.stubEnv("VITE_VEHICLE_3D", "false");

    expect((await loadEnv()).vehicle3d).toBe(false);
  });

  it("fails fast and names the variable when a flag has an invalid value", async () => {
    vi.stubEnv("VITE_VEHICLE_3D", "yes");
    vi.resetModules();

    await expect(import("@/config/env")).rejects.toThrowError(/VITE_VEHICLE_3D/);
  });

  it("is the only module that reads VITE_* variables, apart from the backend address", async () => {
    const sources = import.meta.glob(["/src/**/*.{ts,tsx}", "!/src/**/*.test.{ts,tsx}"], {
      query: "?raw",
      import: "default",
      eager: true,
    }) as Record<string, string>;
    const allowed = new Set(["/src/config/env.ts", "/src/config/apiBaseUrl.ts", "/src/vite-env.d.ts"]);

    // Guard against a glob that silently matches nothing.
    expect(Object.keys(sources).length).toBeGreaterThan(100);
    expect(sources["/src/components/map/useSharedMapInstance.ts"]).toContain("env.mapboxStyleUrl");

    const offenders = Object.entries(sources)
      .filter(([file, text]) => !allowed.has(file) && /import\.meta\.env\??\.VITE_/.test(text))
      .map(([file]) => file);

    expect(offenders).toEqual([]);
  });
});
