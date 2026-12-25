import { useMemo } from "react";

import { useTmsLoad } from "@/hooks/tms-flow/useTmsQueries";
import { useMapboxRoute } from "@/hooks/tms-flow/useMapboxRoute";
import type { TmsApproval, TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import type { useTmsWorkspace } from "@/hooks/tms-flow/useTmsWorkspace";

interface UseDispatchMapContextOptions {
  approvalsOnly: boolean;
  selected: TmsShipmentView | undefined;
  selectedApproval: TmsApproval | undefined;
  workspace: ReturnType<typeof useTmsWorkspace>;
}

/** Lô, tuyến và xe mà bản đồ đang xoay quanh: theo đề xuất ở Duyệt AI, theo lô đang chọn ở Điều phối. */
export const useDispatchMapContext = ({
  approvalsOnly,
  selected,
  selectedApproval,
  workspace,
}: UseDispatchMapContextOptions) => {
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

  return {
    contextTruck,
    contextTruckCode,
    contextTruckId,
    decisionLoad,
    enrichedSelectedDecision,
    selectedDecision,
    selectedLoad,
    shipmentRoute,
  };
};
