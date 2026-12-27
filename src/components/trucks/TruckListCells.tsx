/** Các ô của danh sách xe. */
import { useCan } from "@refinedev/core";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { recordPath, routes } from "@/constants/routes";
import { useTripsByStatus } from "@/hooks/tms-flow/useTripsByStatus";
import { useTruckFormat } from "@/hooks/trucks/useTruckFormat";
import type { Truck } from "@/types/trucks/truck.types";
import { truckModel, truckPlate } from "@/utils/trucks/truckDisplay";

interface TruckCellProps {
  truck: Truck;
}

export const TruckCell = ({ truck }: TruckCellProps) => (
  <TwoLineCell
    main={
      <Link className="table-number-link" to={recordPath(routes.resources.trucks.show, truck.id)}>
        {truckPlate(truck)}
      </Link>
    }
    sub={truckModel(truck)}
  />
);

export const TruckBodyCell = ({ truck }: TruckCellProps) => {
  const { body, capacity } = useTruckFormat();
  return <TwoLineCell main={body(truck)} sub={capacity(truck)} />;
};

export const TruckDriversCell = ({ truck }: TruckCellProps) => {
  const { t } = useTranslation();
  const mainDriver = truck.mainDriverName?.trim();
  if (!mainDriver) return <span className="table-cell-empty">{t("trucks.noDriver")}</span>;
  return <TwoLineCell main={mainDriver} sub={truck.secondaryDriverName?.trim() || t("trucks.noCoDriver")} />;
};

export const TruckPlaceCell = ({ truck }: TruckCellProps) => {
  const { t } = useTranslation();
  const { place } = useTruckFormat();
  // Mọi dòng dùng chung một lượt gọi, không gọi riêng cho từng xe.
  const canListTrips = useCan({ action: "list", resource: "trips" }).data?.can === true;
  const running = useTripsByStatus("IN_PROGRESS", canListTrips);
  const trip = running.data?.data.find(({ truckId }) => truckId === truck.id);
  return <TwoLineCell main={place(truck)} sub={trip ? t("trucks.place.trip", { number: trip.number }) : undefined} />;
};
