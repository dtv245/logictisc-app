import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchRouteEstimate } from "@/api/routing/routing.api";

const origin = { latitude: 21.03, longitude: 105.85 };
const destination = { latitude: 20.86, longitude: 106.68 };

afterEach(() => vi.unstubAllGlobals());

describe("fetchRouteEstimate", () => {
  it("parses the first OSRM route", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ code: "Ok", routes: [{ distance: 120000, duration: 5400 }] })));
    vi.stubGlobal("fetch", fetchMock);
    const estimate = await fetchRouteEstimate([origin, destination]);
    expect(estimate?.durationMinutes).toBe(90);
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("105.85,21.03;106.68,20.86"), expect.objectContaining({ headers: { Accept: "application/json" } }));
  });

  it("fails on an HTTP error instead of inventing a distance", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
    await expect(fetchRouteEstimate([origin, destination])).rejects.toThrow("OSRM_HTTP_503");
  });
});
