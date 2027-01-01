/** Đường đi của đơn đang xếp xe. Không lấy được đường bộ thì nối thẳng hai điểm và báo là nối thẳng. */
import { useMemo } from "react";

import { useShipmentRoute } from "@/hooks/tms-flow/useShipmentRoute";
import type { Load } from "@/types/loads/load.types";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import { lngLat } from "@/utils/tms-flow/fleet";
import { toTmsShipment } from "@/utils/tms-flow/status";

export interface DispatchRoute {
  /** Đơn thiếu tọa độ điểm lấy hoặc điểm giao. */
  isMissingPlace: boolean;
  isReference: boolean;
  line: MapboxLngLat[];
}

const NO_ROUTE: DispatchRoute = { isMissingPlace: false, isReference: false, line: [] };

export const useDispatchRoute = (load: Load | undefined): DispatchRoute => {
  const shipment = useMemo(() => (load ? toTmsShipment(load) : undefined), [load]);
  const { isError, isFallbackStraightLine, isLoading, routeCoordinates } = useShipmentRoute(shipment);

  return useMemo(() => {
    if (!load) return NO_ROUTE;
    const origin = lngLat(load.originLocationLatitude, load.originLocationLongitude);
    const destination = lngLat(load.destinationLocationLatitude, load.destinationLocationLongitude);
    if (!origin || !destination) return { ...NO_ROUTE, isMissingPlace: true };
    // Đang hỏi thì chưa vẽ, để không thoáng hiện đường thẳng.
    if (isLoading) return NO_ROUTE;
    const isReference = isError || isFallbackStraightLine || routeCoordinates.length < 2;
    return { isMissingPlace: false, isReference, line: isReference ? [origin, destination] : routeCoordinates };
  }, [isError, isFallbackStraightLine, isLoading, load, routeCoordinates]);
};
