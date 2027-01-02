/** Lớp vẽ đội xe trên một bản đồ có sẵn: mỗi xe một dấu, mỗi chuyến đang chạy một tuyến. */
import { Grid } from "antd";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

import { FleetDot } from "@/components/map/FleetDot";
import { FleetLegend } from "@/components/map/FleetLegend";
import { FleetRouteLayer } from "@/components/map/FleetRouteLayer";
import { MapMarker } from "@/components/map/MapMarker";
import { MapView } from "@/components/map/MapView";
import { ProposedRouteLayer } from "@/components/map/ProposedRouteLayer";
import { MapTerminals } from "@/components/map/TerminalLayer";
import { useFleetFormat } from "@/hooks/tms-flow/useFleetFormat";
import { MAP_ICON_PALETTE } from "@/lib/mapbox/mapIcons";
import type { FleetRoute, FleetVehicle } from "@/types/tms-flow/fleet.types";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import { isStatus } from "@/utils/status/statusMatch";
import { locatedStops } from "@/utils/tms-flow/fleet";
import type { MapPadding } from "@/utils/tms-flow/focusCamera";
import { markerClassOf } from "@/utils/tms-flow/markerLabel";
import { stopKind } from "@/utils/trips/tripProgress";

/** Nhiều xe hơn mức này thì chỉ hiện biển số khi trỏ vào, để các nhãn không đè nhau. */
const MAX_LABELLED = 40;

/** Điểm lấy hàng xanh lá, điểm giao đỏ, điểm khác xám. */
const STOP_COLOR = {
  delivery: MAP_ICON_PALETTE.delivery.light,
  other: MAP_ICON_PALETTE.inactive.light,
  pickup: MAP_ICON_PALETTE.pickup.light,
};

interface FleetLayersProps {
  /** Bản đồ nhỏ của một xe không có chỗ, cũng không cần chú thích màu. */
  hasLegend?: boolean;
  onSelect: (truckId: string) => void;
  /** Khoảng trống chừa quanh tuyến cho các thẻ nằm đè lên bản đồ. */
  padding: MapPadding;
  /** Tuyến của xe đang chọn theo thứ tự điểm dừng được đề xuất; `isDrawing` là lúc đang áp dụng. */
  proposed?: { isDrawing: boolean; line: MapboxLngLat[] };
  routes: ReadonlyMap<string, FleetRoute>;
  /**
   * Chọn một xe thì các xe khác còn lại gì: `all` giữ nguyên cả tuyến, `dots` chỉ còn dấu xe,
   * `none` ẩn hẳn.
   */
  others?: "all" | "dots" | "none";
  /** Đổi khi tuyến của xe đang chọn vừa đổi, để bản đồ thu vừa tuyến mới. */
  routeKey?: string;
  selected?: FleetVehicle;
  vehicles: readonly FleetVehicle[];
  /** Đổi khi người dùng lọc, để bản đồ ôm lại các xe còn hiện. */
  viewKey?: string;
}

export const FleetLayers = ({
  hasLegend = true,
  onSelect,
  others = "none",
  padding,
  proposed,
  routeKey = "",
  routes,
  selected,
  vehicles,
  viewKey = "",
}: FleetLayersProps) => {
  const { t } = useTranslation();
  const { stopLabel, stopPlace, stopTime } = useFleetFormat();
  const isWide = Grid.useBreakpoint().md === true;

  /** Xe đang được xem riêng: vẽ đủ từng điểm dừng và ôm trọn tuyến của xe đó. */
  const only = others === "all" ? undefined : selected;
  const routed = only ? [only] : vehicles;
  const dotted = only && others === "dots"
    ? [only, ...vehicles.filter(({ truck }) => truck.id !== only.truck.id)]
    : routed;
  const located = dotted.flatMap((vehicle) => (vehicle.position ? [{ ...vehicle, position: vehicle.position }] : []));
  const lines = routed.flatMap(({ truck }) => {
    const route = routes.get(truck.id);
    return route
      ? [{
          done: route.done,
          isFaded: truck.id !== selected?.truck.id,
          isReplaced: proposed?.isDrawing,
          remaining: route.remaining,
        }]
      : [];
  });
  const stops = routed.flatMap(({ etas, stops: tripStops, truck }) => {
    const all = locatedStops(tripStops);
    return (only ? all : all.slice(-1)).map(({ point, stop }) => {
      const isDone = isStatus(stop.status, "departed");
      const eta = etas.find((item) => item.stopId === stop.id);
      return {
        badge: only ? String(tripStops.indexOf(stop) + 1) : "B",
        color: STOP_COLOR[stopKind(stop)],
        isDone,
        key: `${truck.id}-${stop.id}`,
        label: only ? stopLabel(stop, eta) : [stopPlace(stop), stopTime(stop)].filter(Boolean).join(" "),
        point,
      };
    });
  });
  const points: MapboxLngLat[] = [
    ...located.filter(({ truck }) => !only || truck.id === only.truck.id).map(({ position }) => position),
    ...stops.map(({ point }) => point),
    ...(only ? lines.flatMap(({ done, remaining }) => [...done, ...remaining]) : []),
  ];

  const markerClass = markerClassOf(points);
  // Bản đồ hẹp thì chỉ xe đang chọn có nhãn, các xe khác hiện nhãn khi trỏ vào.
  const isQuiet = (truckId: string) =>
    located.length > MAX_LABELLED || (only !== undefined && !isWide && truckId !== only.truck.id);

  return (
    <>
      <MapTerminals />
      <FleetRouteLayer lines={lines} />
      {proposed ? <ProposedRouteLayer {...proposed} /> : null}
      {stops.map(({ badge, color, isDone, key, label, point }) => (
        <MapMarker className={markerClass(point)} key={key} label={label} position={point}>
          <span
            className={isDone ? "fleet-stop fleet-stop--done" : "fleet-stop"}
            style={isDone ? { background: color, borderColor: color } : { borderColor: color }}
          >
            {isDone ? <Check /> : badge}
          </span>
          <span className="fleet-marker__label">{label}</span>
        </MapMarker>
      ))}
      {located.map(({ plate, position, state, truck }) => (
        <MapMarker
          className={markerClass(position, isQuiet(truck.id))}
          key={truck.id}
          label={plate}
          position={position}
        >
          <button
            aria-pressed={truck.id === selected?.truck.id}
            className="fleet-marker__button"
            onClick={() => onSelect(truck.id)}
            type="button"
          >
            <FleetDot state={state} />
            <span className="fleet-marker__label fleet-marker__label--plate">{plate}</span>
            <span className="sr-only">{t(`fleetMap.legend.${state}`)}</span>
          </button>
        </MapMarker>
      ))}
      <MapView
        focusKey={[only?.truck.id ?? viewKey, routeKey, lines.length > 0, points.length > 0, isWide].join("|")}
        padding={padding}
        points={points}
      />
      {hasLegend ? <FleetLegend hasProposal={proposed !== undefined} /> : null}
    </>
  );
};
