/** Bản đồ nhỏ và hai mốc lấy, giao của một đơn. */
import { useOne } from "@refinedev/core";
import { Timeline } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { TmsFlowMap } from "@/components/map/TmsFlowMap";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { useShipmentRoute } from "@/hooks/tms-flow/useShipmentRoute";
import type { Load } from "@/types/loads/load.types";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { placeName } from "@/utils/loads/loadListRow";

interface LoadRouteProps {
  /** Dòng nói thêm dưới tuyến, ví dụ giờ dự kiến đến. */
  children?: ReactNode;
  load: Load;
  mapHeight?: number;
  /** Đơn ở dạng bản đồ đọc được; nơi gọi quyết định xe nào gắn với đơn. */
  shipment: TmsShipmentView;
  truckId?: string | null;
}

export const LoadRoute = ({ children, load, mapHeight, shipment, truckId }: LoadRouteProps) => {
  const { t } = useTranslation();
  const { dayTime, distance } = useLoadFormat();
  const route = useShipmentRoute(shipment);
  const truck = useOne<TruckResponse>({
    id: truckId ?? "",
    queryOptions: { enabled: Boolean(truckId) },
    resource: "trucks",
    errorNotification: false,
  }).data?.data;

  const km = distance(load);
  const pickup = load.pickedUpAt
    ? t("loadList.route.pickedUp", { time: dayTime(load.pickedUpAt) })
    : load.requestedPickupDate && t("loadList.route.pickup", { time: dayTime(load.requestedPickupDate) });
  const delivery = load.deliveredAt
    ? t("loadList.route.delivered", { time: dayTime(load.deliveredAt) })
    : load.requestedDeliveryDate && t("loadList.route.delivery", { time: dayTime(load.requestedDeliveryDate) });

  return (
    <>
      <TmsFlowMap
        compact
        dispatchVehicles={truck ? [truck] : []}
        distanceMeters={route.distanceMeters}
        durationSeconds={route.durationSeconds}
        isFallbackStraightLine={route.isFallbackStraightLine}
        isRouteError={route.isError}
        isRouteLoading={route.isLoading}
        mapHeight={mapHeight}
        routeCoordinates={route.routeCoordinates}
        selectedLoad={shipment}
      />
      <Timeline
        items={[
          {
            children: (
              <TwoLineCell main={placeName(load.originAddressLine1, load.originAddressCity, load.originAddressState) || t("loadList.noPlace")} sub={pickup || t("loadList.noSchedule")} />
            ),
          },
          {
            color: "green",
            children: (
              <TwoLineCell
                main={placeName(load.destinationAddressLine1, load.destinationAddressCity, load.destinationAddressState) || t("loadList.noPlace")}
                sub={[delivery || t("loadList.noSchedule"), km && t("loadList.route.away", { km })].filter(Boolean).join(", ")}
              />
            ),
          },
        ]}
      />
      {children}
    </>
  );
};
