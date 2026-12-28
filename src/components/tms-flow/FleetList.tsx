/** Danh sách xe bên cạnh bản đồ: tìm, lọc theo tình trạng, chọn một xe để xem tuyến. */
import { SearchOutlined } from "@ant-design/icons";
import { Alert, Button, Empty, Flex, Input, Progress, Segmented, Skeleton, theme } from "antd";
import { useTranslation } from "react-i18next";

import { FleetDot } from "@/components/map/FleetDot";
import { StatusTag } from "@/components/ui/StatusTag";
import type { useFleet } from "@/hooks/tms-flow/useFleet";
import { useFleetFormat } from "@/hooks/tms-flow/useFleetFormat";
import type { FleetFilter, FleetRoute, FleetVehicle } from "@/types/tms-flow/fleet.types";
import { displayValue } from "@/utils/formatters/display";
import { isDarkTheme } from "@/utils/status/statusPalette";
import { countFleet } from "@/utils/tms-flow/fleet";
import { fleetColor } from "@/utils/tms-flow/fleetPalette";

interface FleetRowProps {
  isSelected: boolean;
  onSelect: () => void;
  route?: FleetRoute;
  vehicle: FleetVehicle;
}

const FleetRow = ({ isSelected, onSelect, route, vehicle }: FleetRowProps) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const { number, stopPlace, tag, tons } = useFleetFormat();
  const { plate, position, state, stops, trip, truck } = vehicle;

  const from = stops[0] && stopPlace(stops[0]);
  const to = stops.length > 1 ? stopPlace(stops[stops.length - 1]) : "";
  const tripLine = trip && (from && to
    ? t("fleetMap.list.trip", { from, number: displayValue(trip.number), to })
    : t("fleetMap.list.tripNamed", { name: displayValue(trip.name), number: displayValue(trip.number) }));
  const notes = [
    tripLine ?? (state === "available" ? t("fleetMap.list.noTrip") : null),
    position ? null : t("fleetMap.list.noPosition"),
  ].filter(Boolean);
  const { remainingKm, totalKm } = route ?? {};
  const percent = remainingKm != null && totalKm ? Math.round((1 - remainingKm / totalKm) * 100) : null;

  return (
    <li>
      <button aria-pressed={isSelected} className="fleet-row" onClick={onSelect} type="button">
        <FleetDot state={state} />
        <span className="fleet-row__body">
          <span className="fleet-row__head">
            <strong>{plate}</strong>
            <StatusTag {...tag(vehicle)} />
          </span>
          <span className="fleet-row__driver">
            {[truck.mainDriverName?.trim() || t("fleetMap.list.noDriver"), tons(vehicle)].filter(Boolean).join(", ")}
          </span>
          {notes.length > 0 ? <span>{notes.join(". ")}</span> : null}
          {percent === null || remainingKm == null ? null : (
            <span className="fleet-row__progress">
              <Progress
                aria-label={t("fleetMap.list.progress", { percent })}
                percent={percent}
                showInfo={false}
                size="small"
                strokeColor={fleetColor(state, isDarkTheme(token))}
              />
              <span>{t("fleetMap.list.remaining", { km: number(remainingKm) })}</span>
            </span>
          )}
        </span>
      </button>
    </li>
  );
};

const FILTERS: readonly FleetFilter[] = ["all", "running", "free", "stopped"];

interface FleetListProps {
  filter: FleetFilter;
  fleet: ReturnType<typeof useFleet>;
  onFilter: (filter: FleetFilter) => void;
  onQuery: (query: string) => void;
  onSelect: (truckId: string) => void;
  query: string;
  routes: ReadonlyMap<string, FleetRoute>;
  selectedId?: string;
  shown: readonly FleetVehicle[];
}

export const FleetList = ({ filter, fleet, onFilter, onQuery, onSelect, query, routes, selectedId, shown }: FleetListProps) => {
  const { t } = useTranslation();
  const counts = countFleet(fleet.vehicles);
  const retry = (
    <Button onClick={fleet.refetch} size="small">
      {t("actions.retry")}
    </Button>
  );

  const body = () => {
    if (fleet.isLoading) return <Skeleton active className="fleet-list__state" paragraph={{ rows: 8 }} title={false} />;
    if (fleet.isError) {
      return <Alert action={retry} className="fleet-list__state" message={t("fleetMap.list.error")} showIcon type="error" />;
    }
    if (shown.length === 0) {
      const isFiltered = fleet.vehicles.length > 0;
      return (
        <Empty
          className="fleet-list__state"
          description={t(isFiltered ? "fleetMap.list.noMatch" : "fleetMap.list.empty")}
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        >
          {isFiltered ? (
            <Button
              onClick={() => {
                onQuery("");
                onFilter("all");
              }}
            >
              {t("fleetMap.list.clear")}
            </Button>
          ) : null}
        </Empty>
      );
    }
    return (
      <ul aria-label={t("fleetMap.list.label")} className="fleet-list__rows">
        {shown.map((vehicle) => (
          <FleetRow
            isSelected={vehicle.truck.id === selectedId}
            key={vehicle.truck.id}
            onSelect={() => onSelect(vehicle.truck.id)}
            route={routes.get(vehicle.truck.id)}
            vehicle={vehicle}
          />
        ))}
      </ul>
    );
  };

  return (
    <section aria-label={t("fleetMap.list.label")} className="fleet-list" data-testid="live-tracking-list">
      <Flex className="fleet-list__tools" gap={12} vertical>
        <Input
          allowClear
          aria-label={t("fleetMap.search")}
          onChange={(event) => onQuery(event.target.value)}
          placeholder={t("fleetMap.search")}
          prefix={<SearchOutlined />}
          value={query}
        />
        <Segmented<FleetFilter>
          aria-label={t("fleetMap.filter.label")}
          block
          name="fleet-filter"
          onChange={onFilter}
          options={FILTERS.map((value) => ({ label: t(`fleetMap.filter.${value}`, { count: counts[value] }), value }))}
          size="small"
          value={filter}
        />
        {fleet.tripsError ? <Alert action={retry} message={t("fleetMap.list.tripsError")} showIcon type="warning" /> : null}
      </Flex>
      {body()}
    </section>
  );
};
