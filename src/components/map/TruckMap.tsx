/** Bản đồ nhỏ của một xe. */
import { Empty } from "antd";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { FleetMap } from "@/components/map/FleetMap";
import type { FleetRoute } from "@/types/tms-flow/fleet.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import type { Truck } from "@/types/trucks/truck.types";
import { buildFleet } from "@/utils/tms-flow/fleet";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";

const NO_ROUTES: ReadonlyMap<string, FleetRoute> = new Map();

interface TruckMapProps {
  height: number;
  trip?: Trip;
  truck: Truck;
}

export const TruckMap = ({ height, trip, truck }: TruckMapProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const vehicles = useMemo(() => buildFleet([truck as TruckResponse], trip ? [trip] : [], {}), [trip, truck]);

  if (!vehicles[0].position) {
    return <Empty description={t("trucks.noPosition")} image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ marginBlock: 24 }} />;
  }
  return (
    <div style={{ height }}>
      <FleetMap
        hasLegend={false}
        onSelect={(truckId) => navigate(buildTmsUrl("liveTracking", { truckId }))}
        routes={NO_ROUTES}
        vehicles={vehicles}
        viewKey={truck.id}
      />
    </div>
  );
};
