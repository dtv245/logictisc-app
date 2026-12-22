import { Alert, Button, Spin, } from "antd";
import {
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { ApproveSuggestionModal } from "@/components/tms-flow/ApproveSuggestionModal";
import { DispatchMapLayers } from "@/components/map/DispatchMapLayers";
import { DispatchSelectedLoadCard } from "@/components/tms-flow/DispatchSelectedLoadCard";
import { MapShell } from "@/components/map/MapShell";
import { MapTerminals } from "@/components/map/TerminalLayer";
import { ApproveSelectedSuggestionsModal } from "@/components/tms-flow/ApproveSelectedSuggestionsModal";
import { FlowPanel } from "@/components/tms-flow/FlowPanel";
import { LoadCreateModal } from "@/components/loads/LoadCreateModal";
import { TmsContextBar } from "@/components/tms-flow/TmsContextBar";
import { TmsTimeline } from "@/components/tms-flow/TmsTimeline";
import { DispatchMapFallback } from "@/components/tms-flow/DispatchMapFallback";
import { DispatchAssistantPanel } from "@/components/tms-flow/DispatchAssistantPanel";
import { DispatchDecisionDetailPanel } from "@/components/tms-flow/DispatchDecisionDetailPanel";
import { DispatchDecisionList } from "@/components/tms-flow/DispatchDecisionList";
import { DispatchQueueAlerts } from "@/components/tms-flow/DispatchQueueAlerts";
import { DispatchQueuePanel } from "@/components/tms-flow/DispatchQueuePanel";
import { isValidDispatchFilter, parseDispatchFilter } from "@/utils/tms-flow/dispatchQueue";
import { loadShowPath, routes } from "@/constants/routes";
import { useTmsLoad, useTmsTimeline } from "@/hooks/tms-flow/useTmsQueries";
import {
  selectMostUrgentDispatchShipment,
  useDispatchSelection,
} from "@/hooks/tms-flow/useDispatchSelection";
import { useTmsContext } from "@/hooks/tms-flow/useTmsContext";
import { useDispatchApprovals } from "@/hooks/tms-flow/useDispatchApprovals";
import { useDispatchQueue } from "@/hooks/tms-flow/useDispatchQueue";
import { useTmsWorkspace } from "@/hooks/tms-flow/useTmsWorkspace";
import { useMapboxRoute } from "@/hooks/tms-flow/useMapboxRoute";
import { isValidCoordinatePair } from "@/utils/tms-flow/mapbox";
import type {
  TmsApproval,
  TmsQueueFilter,
  TmsShipmentView,
} from "@/types/tms-flow/tmsFlow.types";
import { saveDispatchSearch } from "@/utils/tms-flow/navigation";
import { describeTmsError } from "@/utils/tms-flow/presentation";

export interface DispatchPageProps {
  /** `/tms/approvals` renders the same workspace locked to pending decisions. */
  approvalsOnly?: boolean;
  /** Thanh tab của màn Điều phối hợp nhất (DispatchWorkspacePage), render ở đầu vùng trên bản đồ. */
  renderTabs?: (approvalCount?: number) => ReactNode;
}

export function DispatchPage({ approvalsOnly = false, renderTabs }: DispatchPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const tms = useTmsContext();
  const shipmentParam = searchParams.get("shipment");
  const workspace = useTmsWorkspace({ focusedLoadId: shipmentParam });

  // Persist the dispatch queue (filter/q/shipment) so every "back to dispatch"
  // action can restore it. This writes storage only; it does not touch state.
  useEffect(() => {
    if (!approvalsOnly && location.pathname === routes.tmsFlow.dispatch) {
      saveDispatchSearch(location.search);
    }
  }, [approvalsOnly, location.pathname, location.search]);
  const [reviewed, setReviewed] = useState<TmsApproval | null>(null);
  const [bulkReviewOpen, setBulkReviewOpen] = useState(false);
  const [lastCompletedShipment, setLastCompletedShipment] =
    useState<TmsShipmentView | null>(null);

  const filter: TmsQueueFilter = approvalsOnly
    ? "approvals"
    : parseDispatchFilter(searchParams.get("filter"));
  const invalidFilter = !approvalsOnly && Boolean(
    searchParams.get("filter") && !isValidDispatchFilter(searchParams.get("filter")),
  );
  const query = searchParams.get("q") ?? "";
  const deferredQuery = useDeferredValue(query);
  const decisionParam = searchParams.get("decision");
  // `load` is a read-only alias for the standard `shipment` parameter.
  const loadParam = searchParams.get("load") ?? shipmentParam;

  const {
    approvals,
    approvalIds,
    approvalsError,
    pending,
    riskError,
    riskLoads,
    statuses,
    trucks,
    trucksError,
    unassignedError,
    unassignedLoads,
  } = workspace;
  const {
    activeCollection,
    counts,
    handleQueueScroll,
    handleQueueWheel,
    hasNextLoadsPage,
    isFetchingNextLoadsPage,
    loadMoreShipments,
    queue,
  } = useDispatchQueue({ workspace, filter, query: deferredQuery });

  const defaultShipment = useMemo(
    () => selectMostUrgentDispatchShipment(queue),
    [queue],
  );
  const selection = useDispatchSelection({
    requestedId: approvalsOnly ? null : shipmentParam,
    visibleShipments: queue,
    knownShipments: workspace.allKnownShipments ?? [],
    defaultShipment,
    filter,
    query: deferredQuery,
    approvalLoadIds: approvalIds,
  });
  const selected = selection.status === "selected" ? selection.shipment : undefined;
  const focusedShipment = selected ?? workspace.allKnownShipments?.find(
    (shipment) => shipment.id === shipmentParam,
  );

  const {
    allSelected,
    clearSelection,
    focusApprovals,
    isDecisionSelected,
    selectedApproval,
    selectedApprovals,
    toggleAll,
    toggleDecision,
  } = useDispatchApprovals({
    approvals,
    decisionParam,
    loadParam,
    focusedShipmentId: focusedShipment?.id,
  });

  const selectedDecision = approvalsOnly ? selectedApproval : undefined;
  // A proposal can point at a load the dispatch queue has not loaded; fetch it so
  // the card and the map do not say "pick a proposal" while one is picked.
  const decisionLoadId =
    approvalsOnly && selectedDecision && !selectedDecision.load
      ? selectedDecision.suggestion.loadId
      : undefined;
  const decisionLoad = useTmsLoad(decisionLoadId);
  const enrichedSelectedDecision = useMemo(() => {
    if (!selectedDecision || selectedDecision.load || !decisionLoad.data) {
      return selectedDecision;
    }
    return { ...selectedDecision, load: decisionLoad.data };
  }, [decisionLoad.data, selectedDecision]);
  const selectedLoad = approvalsOnly
    ? (enrichedSelectedDecision?.load ?? decisionLoad.data)
    : selected;
  const originLatitude = selectedLoad?.originLatitude;
  const originLongitude = selectedLoad?.originLongitude;
  const destinationLatitude = selectedLoad?.destinationLatitude;
  const destinationLongitude = selectedLoad?.destinationLongitude;
  const routeOrigin = useMemo(
    () => originLatitude != null && originLongitude != null
      ? { latitude: originLatitude, longitude: originLongitude }
      : null,
    [originLatitude, originLongitude],
  );
  const routeDestination = useMemo(
    () => destinationLatitude != null && destinationLongitude != null
      ? { latitude: destinationLatitude, longitude: destinationLongitude }
      : null,
    [destinationLatitude, destinationLongitude],
  );
  const shipmentRoute = useMapboxRoute(
    routeOrigin,
    routeDestination,
    { enabled: Boolean(selectedLoad) },
  );
  const selectedTruck = workspace.trucks.data?.items.find(
    (truck) => truck.id === selectedLoad?.assignedTruckId,
  );
  // The truck the map focuses: the AI-suggested one on Duyệt AI, the load's own on Điều phối.
  const contextTruckId = approvalsOnly
    ? selectedDecision?.suggestion.truckId
    : selectedLoad?.assignedTruckId;
  const contextTruck = approvalsOnly
    ? (workspace.trucks.data?.items.find((truck) => truck.id === contextTruckId) ??
      selectedDecision?.truck)
    : selectedTruck;
  const contextTruckCode = approvalsOnly
    ? (contextTruck?.number ?? selectedDecision?.suggestion.truckNumber ?? null)
    : (contextTruck?.number ?? selectedLoad?.assignedTruckNumber ?? null);

  const timeline = useTmsTimeline(selectedLoad?.id);
  // isInitialLoading, not isLoading: TanStack v4 keeps a disabled query (no load
  // id) "loading" forever, which spun without ever calling the API.
  const renderTimeline = (limit: number, collapsible = false) =>
    !selectedLoad?.id ? (
      <p className="tms-empty">{t("tmsDispatch.timeline.noLoad")}</p>
    ) : timeline.isInitialLoading ? (
      <Spin size="small" />
    ) : timeline.error ? (
      <Alert
        action={
          <Button
            icon={<RefreshCw size={14} aria-hidden="true" />}
            onClick={() => void timeline.refetch()}
            size="small"
          >
            Thử lại
          </Button>
        }
        description={describeTmsError(timeline.error)}
        message={t("tmsDispatch.timeline.loadError")}
        showIcon
        type="warning"
      />
    ) : (
      <TmsTimeline
        events={timeline.data?.events ?? []}
        limit={limit}
        collapsible={collapsible}
      />
    );
  const locatedTrucks = useMemo(
    () =>
      (trucks.data?.items ?? []).filter(
        (truck) =>
          isValidCoordinatePair(
            truck.currentLocationLatitude,
            truck.currentLocationLongitude,
          ),
      ),
    [trucks.data?.items],
  );

  const updateParam = useCallback(
    (key: string, value: string | undefined) => {
      const next = new URLSearchParams(searchParams);
      if (value) next.set(key, value);
      else next.delete(key);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handleShipmentSelect = useCallback(
    (id: string) => {
      updateParam("shipment", id);
    },
    [updateParam],
  );

  const setFilter = (value: TmsQueueFilter) => {
    const next = new URLSearchParams(searchParams);
    if (value === "all") next.delete("filter");
    else next.set("filter", value);
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    if (approvalsOnly || shipmentParam || selection.status !== "selected") return;
    updateParam("shipment", selection.shipment.id);
  }, [approvalsOnly, selection, shipmentParam, updateParam]);

  const handleDecisionComplete = useCallback(
    (approval: TmsApproval) => {
      const completed = approval.load ?? selected;
      if (!completed) return;
      const actionableLoads = queue.filter(
        (shipment) =>
          shipment.id !== completed.id &&
          shipment.status !== "cancelled" &&
          shipment.status !== "delivered" &&
          (shipment.risk !== "none" ||
            (shipment.riskReasons?.length ?? 0) > 0 ||
            (!shipment.assignedTruckId && !shipment.assignedTruckNumber)),
      );
      const next = selectMostUrgentDispatchShipment(actionableLoads);
      if (!next) return;
      setLastCompletedShipment(completed);
      updateParam("shipment", next.id);
    },
    [queue, selected, updateParam],
  );

  if (workspace.isLoading) {
    return (
      <div className="tms-page tms-flow--centered" aria-busy="true">
        <Spin size="large" />
        <p className="tms-muted">Đang tải dữ liệu điều phối…</p>
      </div>
    );
  }

  if (workspace.error) {
    return (
      <div className="tms-page">
        <Alert
          action={
            <Button
              icon={<RefreshCw size={14} aria-hidden="true" />}
              onClick={() => {
                void workspace.loads.refetch();
                void workspace.riskLoads?.refetch();
                void workspace.unassignedLoads?.refetch();
                void workspace.pending.refetch();
                void workspace.trucks.refetch();
              }}
            >
              Thử lại
            </Button>
          }
          description={describeTmsError(workspace.error)}
          message="Không tải được dữ liệu điều phối"
          showIcon
          type="error"
        />
      </div>
    );
  }

  return (
    <div className="tms-page tms-map-page" data-testid="dispatch-map-page">
      <MapShell
        testId="dispatch-map"
        fallbackContent={<DispatchMapFallback load={selectedLoad ?? null} />}
        top={(
          <>
            <div className="tms-page__lead">
        {renderTabs?.(approvals.length)}
        <div className="tms-row">
          <LoadCreateModal
            onCreated={() => {
              void workspace.loads.refetch();
              void workspace.riskLoads?.refetch();
              void workspace.unassignedLoads?.refetch();
            }}
            trigger={(show) => (
              <Button
                className="tms-dispatch-create-btn"
                icon={<Plus size={15} aria-hidden="true" />}
                onClick={show}
                type="primary"
              >
                Tạo lô hàng
              </Button>
            )}
          />
        </div>
        {workspace.updatedAt ? (
          <span className="tms-refresh-state" role="status">
            {workspace.isRefreshing ? <Spin size="small" aria-hidden="true" /> : null}
            {t("tmsDispatch.refresh.updatedAt", {
              time: new Intl.DateTimeFormat("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              }).format(workspace.updatedAt),
            })}
          </span>
        ) : null}
      </div>
            <TmsContextBar
              active={approvalsOnly ? "approvals" : "dispatch"}
              buildUrl={tms.buildUrl}
              hide={["dispatch", "approvals", "liveTracking"]}
              context={{
                ...tms,
                shipmentId: selectedLoad?.id ?? null,
                truckId: contextTruckId ?? null,
                decisionId: enrichedSelectedDecision?.suggestion.decisionId,
              }}
              hasApproval={
                approvalsOnly
                  ? Boolean(enrichedSelectedDecision)
                  : focusApprovals.length > 0
              }
              shipmentLabel={
                selectedLoad?.number != null
                  ? `#${selectedLoad.number}`
                  : null
              }
              testIdPrefix="dispatch-context"
              truckCode={contextTruckCode}
              truckLabel={contextTruck?.licensePlate ?? contextTruckCode}
            />
          </>
        )}
        leftTitle={approvalsOnly ? t("tmsDispatch.approval.queueTitle") : t("tmsDispatch.queue.title")}
        left={(
          <div className="map-shell__flow-content">
      <DispatchQueueAlerts
        approvalsError={approvalsError}
        approvalsOnly={approvalsOnly}
        collection={activeCollection}
        filter={filter}
        invalidFilter={invalidFilter}
        onClearFilters={() => {
          const next = new URLSearchParams(searchParams);
          next.delete("filter");
          next.delete("q");
          setSearchParams(next, { replace: true });
        }}
        onRetryApprovals={() => {
          void pending.refetch();
          void statuses.refetch();
        }}
        onRetryRisk={() => void riskLoads?.refetch()}
        onRetryTrucks={() => void trucks.refetch()}
        onRetryUnassigned={() => void unassignedLoads?.refetch()}
        onReturnToCompleted={() => {
          if (!lastCompletedShipment) return;
          updateParam("shipment", lastCompletedShipment.id);
          setLastCompletedShipment(null);
        }}
        refreshFailed={Boolean(workspace.refreshFailed)}
        riskError={riskError}
        selection={selection}
        showReturnToCompleted={Boolean(lastCompletedShipment && selected?.id !== lastCompletedShipment.id)}
        trucksError={trucksError}
        unassignedError={unassignedError}
      />

        <FlowPanel
          action={approvalsOnly ? (
            <Button
              disabled={selectedApprovals.length === 0}
              onClick={() => setBulkReviewOpen(true)}
              size="small"
              type="primary"
            >
              Duyệt {selectedApprovals.length} đề xuất
            </Button>
          ) : null}
          subtitle={approvalsOnly
            ? undefined
            : `${queue.length.toLocaleString("vi-VN")} lô trong danh sách`}
          testId={approvalsOnly ? "approvals-list" : "dispatch-queue"}
          title={approvalsOnly ? t("tmsDispatch.approval.queueTitle") : t("tmsDispatch.queue.title")}
        >
          {approvalsOnly ? (
            <DispatchDecisionList
              allSelected={allSelected}
              approvals={approvals}
              focusedDecisionId={selectedDecision?.suggestion.decisionId}
              isDecisionSelected={isDecisionSelected}
              onOpenDecision={(decisionId) => updateParam("decision", decisionId)}
              onToggleAll={toggleAll}
              onToggleDecision={toggleDecision}
              selectedCount={selectedApprovals.length}
            />
          ) : (
            <DispatchQueuePanel
              counts={counts}
              filter={filter}
              hasNextPage={hasNextLoadsPage}
              isFetchingNextPage={isFetchingNextLoadsPage}
              loadedCount={activeCollection?.items.length}
              onFilterChange={setFilter}
              onLoadMore={loadMoreShipments}
              onQueryChange={(value) => updateParam("q", value)}
              onScroll={handleQueueScroll}
              onSelectShipment={handleShipmentSelect}
              onWheel={handleQueueWheel}
              query={query}
              queue={queue}
              selectedShipmentId={selected?.id}
              totalItems={activeCollection?.totalItems}
            />
          )}
        </FlowPanel>
          </div>
        )}
        rightTitle={approvalsOnly ? t("tmsDispatch.approval.detailTitle") : t("tmsDispatch.assistant.title")}
        right={(
<div className="tms-stack tms-dispatch__agent">
          {approvalsOnly ? (
            <DispatchDecisionDetailPanel
              decision={enrichedSelectedDecision}
              hasRequestedDecision={Boolean(decisionParam || loadParam)}
              onOpenShipment={(shipmentId) => navigate(loadShowPath(shipmentId, "dispatch"))}
              onReview={setReviewed}
            />
          ) : (
            <DispatchAssistantPanel
              approvals={focusApprovals}
              focusedShipment={focusedShipment}
              onOpenOverview={() => navigate(routes.tmsFlow.root)}
              onReview={setReviewed}
            />
          )}

          <FlowPanel title={t("tmsDispatch.timeline.title")}>
            {renderTimeline(approvalsOnly ? 4 : 3, true)}
          </FlowPanel>

</div>
        )}
        bottomTitle={t("tmsDispatch.loadFields.selectedLoad")}
        bottom={(
          <DispatchSelectedLoadCard
            approvalsOnly={approvalsOnly}
            loading={selection.status === "loading" || decisionLoad.isInitialLoading}
            onOpenShipment={(shipmentId) => navigate(loadShowPath(shipmentId, "dispatch"))}
            selectedDecision={enrichedSelectedDecision}
            selectedLoad={selectedLoad}
            selectedTruck={contextTruck}
            routeNote={
              shipmentRoute.routeCoordinates.length >= 2
                ? t("tmsDispatch.map.disclaimer")
                : null
            }
          />
        )}
      >
        {/* Kho trước để icon kho nằm dưới tuyến đường và xe. */}
        <MapTerminals />
        <DispatchMapLayers
          otherVehicles={approvalsOnly ? "dim" : "hide"}
          distanceMeters={shipmentRoute.distanceMeters}
          durationSeconds={shipmentRoute.durationSeconds}
          focusVehicleId={approvalsOnly ? selectedDecision?.suggestion.truckId : selectedLoad?.assignedTruckId}
          focusVehicleNumber={approvalsOnly ? selectedDecision?.suggestion.truckNumber ?? selectedDecision?.truck?.number : selectedLoad?.assignedTruckNumber}
          isFallbackStraightLine={shipmentRoute.isFallbackStraightLine}
          isRouteError={shipmentRoute.isError}
          isRouteLoading={shipmentRoute.isLoading}
          load={selectedLoad ?? null}
          routeCoordinates={shipmentRoute.routeCoordinates}
          vehicles={locatedTrucks}
        />
      </MapShell>

      {reviewed ? (
        <ApproveSuggestionModal
          approval={reviewed}
          key={reviewed.suggestion.decisionId}
          onClose={() => setReviewed(null)}
          onDecisionComplete={approvalsOnly ? undefined : handleDecisionComplete}
          onSuggestionChanged={(suggestion) => {
            setReviewed((current) => current ? { ...current, suggestion } : current);
          }}
          open
        />
      ) : null}
      {bulkReviewOpen ? (
        <ApproveSelectedSuggestionsModal
          approvals={selectedApprovals}
          onClose={() => {
            setBulkReviewOpen(false);
            clearSelection();
          }}
          open
        />
      ) : null}
    </div>
  );
}
