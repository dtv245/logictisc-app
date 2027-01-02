/** Bản đồ cả đội xe. Bấm một xe thì thẻ bên trái đổi sang xe đó, các xe khác vẫn ở trên bản đồ. */
import { Empty, Grid, Segmented } from "antd";
import { Maximize2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { OverviewCard } from "@/components/dashboard/OverviewCard";
import { FleetMap } from "@/components/map/FleetMap";
import { FleetVehicleCard } from "@/components/map/FleetVehicleCard";
import { LinkButton } from "@/components/ui/LinkButton";
import { StatusTag } from "@/components/ui/StatusTag";
import { routes } from "@/constants/routes";
import { useFleetFormat } from "@/hooks/tms-flow/useFleetFormat";
import type { CardState } from "@/types/dashboard/overview.types";
import type { FleetRoute, FleetVehicle } from "@/types/tms-flow/fleet.types";

const FILTERS = {
  all: () => true,
  running: ({ group }: FleetVehicle) => group === "running",
  late: ({ state }: FleetVehicle) => state === "late",
  free: ({ group }: FleetVehicle) => group === "free",
} as const satisfies Record<string, (vehicle: FleetVehicle) => boolean>;
type Filter = keyof typeof FILTERS;

/** Thay cho bản đồ khi bản đồ không hiện được: xe nào, tình trạng ra sao, đang tới đâu. */
const VehicleTextList = ({ vehicles }: { vehicles: readonly FleetVehicle[] }) => {
  const { t } = useTranslation();
  const { stopPlace, tag } = useFleetFormat();
  return (
    <ul aria-label={t("overview.map.list")} className="overview-vehicles">
      {vehicles.map((vehicle) => {
        const { plate, situation, truck } = vehicle;
        const place = situation.nextStop && stopPlace(situation.nextStop);
        return (
          <li key={truck.id}>
            <strong>{plate}</strong>
            <span>{[truck.mainDriverName?.trim(), place && t("overview.map.heading", { place })].filter(Boolean).join(", ")}</span>
            <StatusTag {...tag(vehicle)} />
          </li>
        );
      })}
    </ul>
  );
};

interface FleetMapCardProps {
  routes: ReadonlyMap<string, FleetRoute>;
  state: CardState;
  vehicles: readonly FleetVehicle[];
}

export const FleetMapCard = ({ routes: fleetRoutes, state, vehicles }: FleetMapCardProps) => {
  const { t } = useTranslation();
  const isWide = Grid.useBreakpoint().md === true;
  const [filter, setFilter] = useState<Filter>("all");
  // `undefined` là chưa chọn: khi đó thẻ mở sẵn xe đang chạy đứng đầu, tức là xe trễ nếu có.
  const [chosenId, setChosenId] = useState<string | null>();

  const shown = vehicles.filter(FILTERS[filter]);
  const selected = chosenId === undefined
    ? shown.find(({ position, trip }) => trip && position)
    : shown.find(({ truck }) => truck.id === chosenId);
  const card = selected ? (
    <FleetVehicleCard
      key={selected.truck.id}
      onClose={() => setChosenId(null)}
      route={fleetRoutes.get(selected.truck.id)}
      vehicle={selected}
    />
  ) : null;

  return (
    <OverviewCard
      extra={
        <>
          {vehicles.length > 0 ? (
            <Segmented<Filter>
              aria-label={t("overview.map.filter")}
              name="overview-map-filter"
              onChange={setFilter}
              options={(Object.keys(FILTERS) as Filter[]).map((value) => ({
                label: t(`overview.map.${value}`, { count: vehicles.filter(FILTERS[value]).length }),
                value,
              }))}
              size="small"
              value={filter}
            />
          ) : null}
          <LinkButton
            aria-label={t("overview.map.open")}
            className="overview-map__open"
            icon={<Maximize2 />}
            size="small"
            title={t("overview.map.open")}
            to={routes.tmsFlow.liveTracking}
            type="text"
          />
        </>
      }
      isFlush
      size="two-thirds"
      state={state}
      title={t("overview.map.title")}
    >
      {vehicles.length === 0 ? (
        <Empty className="overview-card__state" description={t("overview.map.empty")} image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        <>
          <div className="overview-map__canvas">
            <FleetMap
              fallback={<VehicleTextList vehicles={shown} />}
              keepsOthers
              onSelect={(truckId) => setChosenId(truckId === selected?.truck.id ? null : truckId)}
              overlay={isWide ? card : null}
              routes={fleetRoutes}
              selected={selected}
              testId="overview-map"
              vehicles={shown}
              viewKey={filter}
            />
          </div>
          {isWide ? null : card}
        </>
      )}
    </OverviewCard>
  );
};
