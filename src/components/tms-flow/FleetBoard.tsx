/** Danh sách xe và bản đồ dùng chung một bộ lọc; xe đang chọn nằm trên địa chỉ trang. */
import { Alert, Button, Grid } from "antd";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { FleetMap } from "@/components/map/FleetMap";
import { FleetList } from "@/components/tms-flow/FleetList";
import { FleetVehicleCard } from "@/components/tms-flow/FleetVehicleCard";
import type { useFleet } from "@/hooks/tms-flow/useFleet";
import { useFleetRoutes } from "@/hooks/tms-flow/useFleetRoutes";
import type { FleetFilter } from "@/types/tms-flow/fleet.types";
import { filterFleet, parseFleetFilter } from "@/utils/tms-flow/fleet";

import "./FleetBoard.scss";

export const FleetBoard = ({ fleet }: { fleet: ReturnType<typeof useFleet> }) => {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const isWide = Grid.useBreakpoint().xl === true;
  const cardRef = useRef<HTMLDivElement>(null);

  const filter = parseFleetFilter(params.get("vehicleFilter"));
  const selectedId = params.get("truck") ?? undefined;
  const selected = fleet.vehicles.find(({ truck }) => truck.id === selectedId);
  const isMissing = Boolean(selectedId) && !selected && !fleet.isLoading && !fleet.isError;
  const shown = filterFleet(fleet.vehicles, filter, query);
  const routes = useFleetRoutes(fleet.vehicles);

  const show = (next: { filter?: FleetFilter; truckId?: string }) => {
    const nextFilter = next.filter ?? filter;
    setParams(
      {
        ...(nextFilter === "all" ? {} : { vehicleFilter: nextFilter }),
        ...(next.truckId ? { truck: next.truckId } : {}),
      },
      { replace: true },
    );
  };
  const toggle = (truckId: string) => show({ truckId: truckId === selectedId ? undefined : truckId });
  const close = () => show({});

  // Màn hẹp xếp dọc, thẻ xe có thể nằm ngoài khung nhìn khi bấm một xe ở cuối danh sách.
  useEffect(() => {
    if (!isWide && selectedId) cardRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [isWide, selectedId]);

  const card = selected ? (
    <FleetVehicleCard key={selected.truck.id} onClose={close} route={routes.get(selected.truck.id)} vehicle={selected} />
  ) : null;

  return (
    <div className="fleet-board">
      <div className="fleet-board__side">
        {isMissing ? (
          <Alert
            action={<Button onClick={close} size="small">{t("fleetMap.card.close")}</Button>}
            className="fleet-board__notice"
            message={t("fleetMap.card.missing")}
            showIcon
            type="warning"
          />
        ) : null}
        {card && !isWide ? <div ref={cardRef}>{card}</div> : null}
        <FleetList
          filter={filter}
          fleet={fleet}
          onFilter={(value) => show({ filter: value })}
          onQuery={setQuery}
          onSelect={toggle}
          query={query}
          routes={routes}
          selectedId={selectedId}
          shown={shown}
        />
      </div>
      <div className="fleet-board__map">
        <FleetMap
          onSelect={toggle}
          overlay={isWide ? card : null}
          routes={routes}
          selected={selected}
          testId="live-tracking-map"
          vehicles={shown}
          viewKey={`${filter}|${query.trim()}`}
        />
      </div>
    </div>
  );
};
