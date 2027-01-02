/** Tab Theo dõi: danh sách xe và bản đồ dùng chung một bộ lọc; xe đang chọn nằm trên địa chỉ trang. */
import { Alert, Button, Empty } from "antd";
import { Truck } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { FleetLayers } from "@/components/map/FleetLayers";
import { FleetVehicleCard } from "@/components/map/FleetVehicleCard";
import { WorkspaceMap } from "@/components/tms-flow/DispatchWorkspace";
import { FleetList } from "@/components/tms-flow/FleetList";
import { SidePanel } from "@/components/tms-flow/SidePanel";
import { StopReorderCard } from "@/components/tms-flow/StopReorderCard";
import { TripLogCard } from "@/components/tms-flow/TripLogCard";
import { TripProgress } from "@/components/tms-flow/TripProgress";
import { useWorkspace, useWorkspaceUpdatedAt } from "@/components/tms-flow/WorkspaceContext";
import { useFleet } from "@/hooks/tms-flow/useFleet";
import { useFleetRoutes } from "@/hooks/tms-flow/useFleetRoutes";
import { useStopReorder } from "@/hooks/tms-flow/useStopReorder";
import type { FleetFilter } from "@/types/tms-flow/fleet.types";
import { filterFleet, parseFleetFilter } from "@/utils/tms-flow/fleet";
import { workspacePadding } from "@/utils/tms-flow/workspacePadding";

export const FleetBoard = ({ isAllowed }: { isAllowed: boolean }) => {
  const { t } = useTranslation();
  const { panels } = useWorkspace();
  const fleet = useFleet({ enabled: isAllowed });
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  useWorkspaceUpdatedAt(fleet.loadedAt);

  const filter = parseFleetFilter(params.get("vehicleFilter"));
  const selectedId = params.get("truck") ?? undefined;
  const selected = fleet.vehicles.find(({ truck }) => truck.id === selectedId);
  const isMissing = Boolean(selectedId) && !selected && !fleet.isLoading && !fleet.isError;
  const shown = filterFleet(fleet.vehicles, filter, query);
  const routes = useFleetRoutes(fleet.vehicles);

  const reorder = useStopReorder({ refetch: fleet.refetch, vehicle: selected });
  const offeredStops = reorder.appliedAt ? undefined : reorder.proposal?.stops;
  /** Cùng xe đó nhưng đi theo thứ tự được đề xuất, để lấy tuyến tím. */
  const offered = useMemo(
    () => (selected && offeredStops ? [{ ...selected, stops: offeredStops }] : []),
    [offeredStops, selected],
  );
  const offeredRoute = useFleetRoutes(offered).get(offered[0]?.truck.id ?? "");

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
  const close = () => {
    show({});
    panels.open("list");
  };
  const toggle = (truckId: string) => {
    if (truckId === selectedId && panels.isOpen("detail")) {
      close();
      return;
    }
    show({ truckId });
    panels.open("detail");
  };

  const detail = () => {
    if (isMissing) {
      return (
        <Alert
          action={<Button onClick={close} size="small">{t("fleetMap.card.close")}</Button>}
          message={t("fleetMap.card.missing")}
          showIcon
          type="warning"
        />
      );
    }
    if (!selected) {
      return (
        <Empty
          className="side-panel__empty"
          description={t("fleetMap.detail.empty")}
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      );
    }
    return (
      <>
        <StopReorderCard
          isReference={offeredRoute?.isReference === true}
          key={`reorder-${selected.truck.id}`}
          reorder={reorder}
          vehicle={selected}
        />
        <div className="panel-card panel-card--flush">
          <FleetVehicleCard
            key={selected.truck.id}
            onClose={close}
            route={routes.get(selected.truck.id)}
            vehicle={selected}
          />
        </div>
        {selected.trip ? <TripLogCard stops={selected.stops} /> : null}
      </>
    );
  };

  return (
    <>
      <SidePanel
        badge={fleet.vehicles.length}
        count={fleet.loadedAt ? t("fleetMap.summary", { count: fleet.vehicles.length }) : undefined}
        icon={<Truck />}
        side="list"
        title={t("fleetMap.list.title")}
      >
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
      </SidePanel>
      {/* Xếp dọc mà chưa chọn xe thì cột này chỉ đẩy danh sách xuống. */}
      {panels.isStacked && !selectedId ? null : (
        <SidePanel icon={<Truck />} side="detail" title={t("fleetMap.detail.title")}>
          {detail()}
        </SidePanel>
      )}
      {selected?.trip ? <TripProgress vehicle={selected} /> : null}
      <WorkspaceMap>
        <FleetLayers
          onSelect={toggle}
          others="dots"
          padding={workspacePadding(panels.isStacked, Boolean(selected?.trip))}
          proposed={offeredRoute && { isDrawing: reorder.sending === "apply", line: offeredRoute.remaining }}
          routeKey={reorder.appliedAt ? String(reorder.appliedAt) : undefined}
          routes={routes}
          selected={selected}
          vehicles={shown}
          viewKey={`${filter}|${query.trim()}`}
        />
      </WorkspaceMap>
    </>
  );
};
