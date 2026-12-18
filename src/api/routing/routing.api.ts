/**
 * BIZ-07: road-distance estimates from an OSRM-compatible routing service.
 *
 * Production must set VITE_ROUTING_API_URL. The public demo server is only a
 * development fallback: it has no service guarantee.
 */
import {
  buildOsrmRouteUrl,
  parseOsrmRouteResponse,
  type GeoCoordinate,
  type RouteEstimate,
} from "@/utils/routeEstimate";
import { env } from "@/config/env";

export const routingBaseUrl = (): string => env.routingApiUrl;

export async function fetchRouteEstimate(
  origin: GeoCoordinate,
  destination: GeoCoordinate,
  { includeGeometry = false, signal }: { includeGeometry?: boolean; signal?: AbortSignal } = {},
): Promise<RouteEstimate | null> {
  const response = await fetch(
    buildOsrmRouteUrl(routingBaseUrl(), origin, destination, { includeGeometry }),
    { signal, headers: { Accept: "application/json" } },
  );
  if (!response.ok) {
    throw new Error(`OSRM_HTTP_${response.status}`);
  }
  return parseOsrmRouteResponse(await response.json());
}
