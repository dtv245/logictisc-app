/** Phần bản đồ của Hàng chờ và Chờ duyệt: tuyến của đơn đang chọn và các xe app đề xuất. */
import { useTranslation } from "react-i18next";

import { FleetDot } from "@/components/map/FleetDot";
import { FleetLegend } from "@/components/map/FleetLegend";
import { FleetRouteLayer } from "@/components/map/FleetRouteLayer";
import { LegendPin } from "@/components/map/MapLegendIcons";
import { MapMarker } from "@/components/map/MapMarker";
import { MapView } from "@/components/map/MapView";
import { MapTerminals } from "@/components/map/TerminalLayer";
import { useWorkspace } from "@/components/tms-flow/WorkspaceContext";
import type { DispatchRoute } from "@/hooks/tms-flow/useDispatchRoute";
import type { useDispatchSuggestion } from "@/hooks/tms-flow/useDispatchSuggestion";
import type { Load } from "@/types/loads/load.types";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import { placeName } from "@/utils/loads/loadListRow";
import { lngLat, truckState } from "@/utils/tms-flow/fleet";
import { markerClassOf } from "@/utils/tms-flow/markerLabel";
import { workspacePadding } from "@/utils/tms-flow/workspacePadding";

const PIN_SIZE = 30;

interface DispatchMapProps {
  dispatch: ReturnType<typeof useDispatchSuggestion>;
  load?: Load;
  route: DispatchRoute;
}

export const DispatchMap = ({ dispatch, load, route }: DispatchMapProps) => {
  const { t } = useTranslation();
  const { isStacked } = useWorkspace().panels;
  const { choose, selected, suggestions, truckOf } = dispatch;

  const origin = load && lngLat(load.originLocationLatitude, load.originLocationLongitude);
  const destination = load && lngLat(load.destinationLocationLatitude, load.destinationLocationLongitude);
  const trucks = suggestions.flatMap(({ decisionId, truckId, truckNumber }) => {
    const truck = truckOf(truckId);
    const position = truck && lngLat(truck.currentLocationLatitude, truck.currentLocationLongitude);
    return position
      ? [{ decisionId, isSelected: decisionId === selected?.decisionId, plate: truckNumber ?? truck.number, position, state: truckState(truck) }]
      : [];
  });
  const points: MapboxLngLat[] = [
    ...(origin ? [origin] : []),
    ...(destination ? [destination] : []),
    ...route.line,
    ...trucks.filter(({ isSelected }) => isSelected).map(({ position }) => position),
  ];

  const markerClass = markerClassOf(points);

  return (
    <>
      <MapTerminals />
      <FleetRouteLayer lines={route.line.length > 1 ? [{ done: [], isFaded: false, remaining: route.line }] : []} />
      {origin ? (
        <MapMarker
          anchor="bottom"
          label={t("dispatchBoard.progress.pickup", { place: placeName(load.originAddressCity, load.originAddressState) })}
          position={origin}
        >
          <LegendPin label="A" size={PIN_SIZE} type="origin" />
        </MapMarker>
      ) : null}
      {destination ? (
        <MapMarker
          anchor="bottom"
          label={t("dispatchBoard.progress.delivery", { place: placeName(load.destinationAddressCity, load.destinationAddressState) })}
          position={destination}
        >
          <LegendPin label="B" size={PIN_SIZE} type="destination" />
        </MapMarker>
      ) : null}
      {trucks.map(({ decisionId, isSelected, plate, position, state }) => (
        <MapMarker className={markerClass(position)} key={decisionId} label={plate} position={position}>
          <button
            aria-pressed={isSelected}
            className="fleet-marker__button"
            onClick={() => choose(decisionId)}
            type="button"
          >
            <FleetDot state={state} />
            <span className="fleet-marker__label fleet-marker__label--plate">{plate}</span>
            <span className="sr-only">{t(`fleetMap.legend.${state}`)}</span>
          </button>
        </MapMarker>
      ))}
      <MapView
        focusKey={[load?.id, route.line.length > 1, selected?.decisionId, trucks.length > 0, isStacked].join("|")}
        padding={workspacePadding(isStacked, Boolean(load))}
        points={points}
      />
      {trucks.length > 0 ? <FleetLegend hasRoutes={false} /> : null}
    </>
  );
};
