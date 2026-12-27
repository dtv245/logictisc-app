/** Bản đồ tuyến của một chuyến: điểm đầu, điểm cuối, các điểm giữa và xe nếu xe có tọa độ. */
import { useCan, useOne } from "@refinedev/core";
import { Alert, Button, Empty, Skeleton } from "antd";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { TmsFlowMap } from "@/components/map/TmsFlowMap";
import { useTripRoute } from "@/hooks/trips/useTripRoute";
import type { ApiError } from "@/types/api.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { tripStopsToWaypoints } from "@/utils/loads/loadMapWaypoints";
import { isValidCoordinatePair } from "@/utils/tms-flow/mapbox";

interface TripRouteMapPanelProps {
  /** Chỉ có bản đồ, không có khối chữ và chú thích bên dưới. */
  compact?: boolean;
  mapHeight?: number;
  trip: Pick<Trip, "id" | "truckId" | "truckNumber">;
}

export const TripRouteMapPanel = ({ compact = false, mapHeight, trip }: TripRouteMapPanelProps) => {
  const { t } = useTranslation();
  const route = useTripRoute(String(trip.id));
  const { data: truckAccess } = useCan({
    action: "show",
    resource: "trucks",
    queryOptions: { enabled: Boolean(trip.truckId) },
  });
  const { data: truckResponse } = useOne<TruckResponse, ApiError>({
    errorNotification: false,
    id: trip.truckId ?? "",
    queryOptions: { enabled: Boolean(trip.truckId) && truckAccess?.can === true, retry: false },
    resource: "trucks",
  });
  const truck = truckResponse?.data;

  const waypoints = useMemo(() => {
    const located = route.stops.filter((stop) =>
      isValidCoordinatePair(stop.latitude, stop.longitude),
    );
    return tripStopsToWaypoints(located.slice(1, -1), null, {
      pickup: t("tmsDispatch.map.origin"),
      delivery: t("tmsDispatch.map.destination"),
    });
  }, [route.stops, t]);

  if (route.stopsLoading) return <Skeleton active paragraph={{ rows: compact ? 3 : 4 }} />;
  if (route.stopsError) {
    return (
      <Alert
        action={
          <Button onClick={route.refetchStops} size="small">
            {t("actions.retry")}
          </Button>
        }
        message={t("tripList.map.stopsError")}
        showIcon
        type="warning"
      />
    );
  }
  if (!route.routeSource) return <Empty description={t("tripList.map.notEnoughStops")} />;

  return (
    <TmsFlowMap
      compact={compact}
      dispatchVehicles={truck ? [truck] : []}
      distanceMeters={route.distanceMeters}
      durationSeconds={route.durationSeconds}
      isFallbackStraightLine={route.isReferenceLine}
      isRouteError={route.isRouteError}
      isRouteLoading={route.isRouteLoading}
      mapHeight={mapHeight}
      recenterLabel={t("tripList.map.recenter")}
      routeCoordinates={route.mapCoordinates}
      selectedLoad={{
        ...route.routeSource.load,
        assignedTruckId: trip.truckId ?? undefined,
        assignedTruckNumber: trip.truckNumber ?? undefined,
      }}
      subtitle={`${route.routeSource.origin.label} → ${route.routeSource.destination.label}`}
      title={t("tripList.map.title")}
      waypoints={waypoints}
    />
  );
};
