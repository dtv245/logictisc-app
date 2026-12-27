/** Đường đi của các xe đang có chuyến. Đường bộ chỉ phụ thuộc điểm dừng nên xe chạy không phải hỏi lại. */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { fetchRouteEstimate } from "@/api/routing/routing.api";
import type { FleetRoute, FleetVehicle } from "@/types/tms-flow/fleet.types";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import { milesToKm } from "@/utils/loads/loadUnits";
import { locatedStops, splitFleetRoute } from "@/utils/tms-flow/fleet";

interface RoutePath {
  coordinates: MapboxLngLat[];
  km: number;
}

const pathKey = (vehicle: FleetVehicle): string => {
  const points = locatedStops(vehicle.stops).map(({ point }) => point.join(","));
  return new Set(points).size > 1 ? points.join(";") : "";
};

const fetchPath = async (key: string): Promise<RoutePath | null> => {
  const points = key.split(";").map((pair) => {
    const [longitude, latitude] = pair.split(",").map(Number);
    return { latitude, longitude };
  });
  const route = await fetchRouteEstimate(points, { includeGeometry: true });
  return route?.coordinates ? { coordinates: route.coordinates, km: milesToKm(route.distanceMiles) } : null;
};

const NO_PATHS: Record<string, RoutePath | null> = {};

export const useFleetRoutes = (vehicles: readonly FleetVehicle[]): ReadonlyMap<string, FleetRoute> => {
  const queryClient = useQueryClient();
  const keys = useMemo(() => [...new Set(vehicles.map(pathKey).filter(Boolean))].sort(), [vehicles]);

  const { data: paths = NO_PATHS } = useQuery({
    enabled: keys.length > 0,
    keepPreviousData: true,
    queryFn: async () => {
      const found = await Promise.allSettled(
        keys.map((key) =>
          queryClient.fetchQuery({ queryFn: () => fetchPath(key), queryKey: ["route-path", key], staleTime: Infinity })),
      );
      return Object.fromEntries(
        keys.map((key, index) => {
          const path = found[index];
          return [key, path.status === "fulfilled" ? path.value : null];
        }),
      );
    },
    queryKey: ["route-paths", keys],
    staleTime: 10 * 60_000,
  });

  return useMemo(
    () =>
      new Map(
        vehicles.flatMap((vehicle) => {
          const key = pathKey(vehicle);
          // Chưa hỏi xong thì chưa vẽ, để không thoáng hiện đường thẳng.
          if (!key || !(key in paths)) return [];
          const route = splitFleetRoute(vehicle, paths[key]);
          return route ? [[vehicle.truck.id, route] as const] : [];
        }),
      ),
    [paths, vehicles],
  );
};
