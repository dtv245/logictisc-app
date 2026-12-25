import { Button, Spin } from "antd";
import { MapPin, RefreshCw } from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useSearchParams } from "react-router-dom";

import { MapShell } from "@/components/map/MapShell";
import { MapTerminals } from "@/components/map/TerminalLayer";
import { TmsContextBar } from "@/components/layout/TmsContextBar";
import { useTmsContext } from "@/hooks/tms-flow/useTmsContext";
import { useTmsWorkspace } from "@/hooks/tms-flow/useTmsWorkspace";
import {
  buildTrucksWithLoads,
  countFleetStatus,
  type FleetFilter,
  matchesFleetFilter,
  parseFleetFilter,
} from "@/utils/tms-flow/fleetStatus";
import { LiveTrackingMapContent } from "@/components/tms-flow/LiveTrackingMapContent";
import { useLiveTrackingRoute } from "@/hooks/tms-flow/useLiveTrackingRoute";
import {
  LiveTrackingVehiclePanel,
} from "@/components/tms-flow/LiveTrackingVehiclePanel";
import { LiveTrackingDetailPanel } from "@/components/tms-flow/LiveTrackingDetailPanel";
import "@/components/tms-flow/DispatchControls.scss";

export interface LiveTrackingPageProps {
  /** Thanh tab của màn Điều phối hợp nhất (DispatchWorkspacePage), render ở đầu vùng trên bản đồ. */
  renderTabs?: (approvalCount?: number) => ReactNode;
}

export function LiveTrackingPage({ renderTabs }: LiveTrackingPageProps = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const tms = useTmsContext();
  const workspace = useTmsWorkspace();
  // Bộ lọc nằm trên URL (vehicleFilter) để Dashboard mở thẳng tab Theo dõi xe đã lọc.
  const filter = parseFleetFilter(searchParams.get("vehicleFilter"));
  const setFilter = (v: FleetFilter) => { const n = new URLSearchParams(searchParams); if (v === "all") n.delete("vehicleFilter"); else n.set("vehicleFilter", v); setSearchParams(n, { replace: true }); };
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"truck" | "route">("truck");
  const deferredQuery = useDeferredValue(query);

  // The URL is the source of truth for the focused truck.
  const selectedTruckId = searchParams.get("truck") ?? undefined;
  const setSelectedTruckId = useCallback(
    (id: string) => {
      const next = new URLSearchParams(searchParams);
      next.set("truck", id);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const trucksWithLoads = useMemo(
    () => buildTrucksWithLoads(workspace.trucks.data?.items ?? [], workspace.shipments),
    [workspace.trucks.data?.items, workspace.shipments],
  );
  const locatedTrucks = useMemo(
    () => trucksWithLoads.map(({ truck }) => truck),
    [trucksWithLoads],
  );

  const filteredVehicles = useMemo(() => {
    const search = deferredQuery.trim().toLocaleLowerCase("vi-VN");
    return trucksWithLoads.filter((item) => {
      if (!matchesFleetFilter(item, filter)) return false;
      const { truck, load } = item;
      if (!search) return true;
      return [
        truck.number,
        truck.licensePlate ?? "",
        truck.mainDriverName ?? "",
        load?.number.toString() ?? "",
        load?.customerName ?? "",
        load?.originCity ?? "",
        load?.destinationCity ?? "",
      ].some((value) => value.toLocaleLowerCase("vi-VN").includes(search));
    });
  }, [trucksWithLoads, filter, deferredQuery]);

  const selected = useMemo(() => {
    if (selectedTruckId) {
      return trucksWithLoads.find(
        ({ truck }) => truck.id === selectedTruckId,
      );
    }
    return filteredVehicles[0];
  }, [filteredVehicles, trucksWithLoads, selectedTruckId]);
  const selectedTruck = selected?.truck;
  const selectedLoad = selected?.load;
  const trucksReady =
    !workspace.trucks.isLoading && Boolean(workspace.trucks.data);
  const invalidTruck =
    Boolean(selectedTruckId) && trucksReady && !selectedTruck;

  // With no explicit selection, persist the first visible truck so refresh and
  // Back keep the same focus. This is a router write, not React state.
  useEffect(() => {
    if (selectedTruckId || workspace.trucks.isLoading) return;
    const firstTruckId = filteredVehicles[0]?.truck.id;
    if (!firstTruckId) return;
    const next = new URLSearchParams(searchParams);
    next.set("truck", firstTruckId);
    setSearchParams(next, { replace: true });
  }, [
    filteredVehicles,
    searchParams,
    selectedTruckId,
    setSearchParams,
    workspace.trucks.isLoading,
  ]);

  const {
    activeRouteCoordinates,
    distanceRemainingKm,
    isEnRoute,
    mapVehicles,
    routeLines,
    routeQuery,
  } = useLiveTrackingRoute({ locatedTrucks, selectedLoad, selectedTruck });

  const handleSelectTruck = useCallback(
    (id: string) => {
      setSelectedTruckId(id);
      setViewMode("truck");
    },
    [setSelectedTruckId],
  );

  const handleMapVehicleSelect = useCallback(
    (id: string) => {
      if (!filteredVehicles.some(({ truck }) => truck.id === id)) {
        // Bộ lọc và xe đang chọn cùng nằm trong URL: ghi một lần, nếu không lần ghi sau đè lần trước.
        const next = new URLSearchParams(searchParams);
        next.delete("vehicleFilter");
        next.set("truck", id);
        setSearchParams(next, { replace: true });
        setQuery("");
      } else {
        setSelectedTruckId(id);
      }
      setViewMode("truck");
    },
    [filteredVehicles, searchParams, setSearchParams, setSelectedTruckId],
  );

  const counts = useMemo(() => countFleetStatus(trucksWithLoads), [trucksWithLoads]);

  return (
    <div className="tms-page tms-map-page" data-testid="live-tracking-map-page">
      <MapShell
        leftTitle="Xe có vị trí"
        rightTitle="Chi tiết xe đang chọn"
        top={(
          <>
            <div className="tms-page__lead">
              {renderTabs?.(workspace.approvals?.length)}
              <Button
                className="tms-dispatch-secondary-btn"
                icon={<RefreshCw size={14} aria-hidden="true" />}
                loading={workspace.trucks.isFetching}
                onClick={() => void workspace.trucks.refetch()}
              >
                Làm mới vị trí
              </Button>
              {workspace.trucks.isLoading ? (
                <div className="tms-refresh-state" role="status" aria-live="polite">
                  <Spin size="small" aria-hidden="true" /> Đang tải vị trí xe…
                </div>
              ) : (
                <span className="tms-refresh-state">
                  {locatedTrucks.length} xe · vị trí theo tọa độ đã ghi nhận
                </span>
              )}
              {!workspace.trucks.isLoading && locatedTrucks.length === 0 ? (
                <span className="map-shell__no-vehicles" role="status">
                  <MapPin size={16} aria-hidden="true" /> Chưa có vị trí xe nào
                </span>
              ) : null}
            </div>
            <TmsContextBar
              active="liveTracking"
              buildUrl={tms.buildUrl}
              hide={["dispatch", "approvals", "liveTracking"]}
              context={{
                ...tms,
                shipmentId: selectedLoad?.id ?? null,
                truckId: selectedTruck?.id ?? null,
              }}
              shipmentLabel={
                selectedLoad?.number != null
                  ? `#${selectedLoad.number}`
                  : null
              }
              testIdPrefix="live-context"
              truckCode={selectedTruck?.number ?? null}
              truckLabel={
                selectedTruck?.licensePlate ?? selectedTruck?.number ?? null
              }
            />
          </>
        )}
        left={(
          <LiveTrackingVehiclePanel
            counts={counts}
            filter={filter}
            filteredVehicles={filteredVehicles}
            handleSelectTruck={handleSelectTruck}
            locatedTrucks={locatedTrucks}
            query={query}
            selectedTruck={selectedTruck}
            setFilter={setFilter}
            setQuery={setQuery}
            workspace={workspace}
          />
        )}
        right={(
          <LiveTrackingDetailPanel
            distanceRemainingKm={distanceRemainingKm}
            invalidTruck={invalidTruck}
            isEnRoute={isEnRoute}
            routeLines={routeLines}
            selectedLoad={selectedLoad}
            selectedTruck={selectedTruck}
            setViewMode={setViewMode}
            tms={tms}
            viewMode={viewMode}
            workspace={workspace}
          />
        )}
      >
        {/* Kho trước để icon kho nằm dưới tuyến đường và xe. */}
        <MapTerminals />
        <LiveTrackingMapContent
          autoFitVehicle={viewMode === "truck"}
          anchorOriginToPickup={!isEnRoute}
          load={selectedLoad}
          onVehicleSelect={handleMapVehicleSelect}
          routeCoordinates={activeRouteCoordinates}
          routeError={routeQuery.isError}
          routeLoading={routeQuery.isLoading}
          selectedTruck={selectedTruck}
          vehicles={mapVehicles}
        />
      </MapShell>
    </div>
  );
}
