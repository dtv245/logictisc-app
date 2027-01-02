/** Bản đồ đội xe: mỗi xe một dấu, mỗi chuyến đang chạy một tuyến. Chọn một xe thì chỉ còn xe đó, trừ khi `keepsOthers`. */
import { Grid } from "antd";
import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { FleetDot } from "@/components/map/FleetDot";
import { FleetLegend } from "@/components/map/FleetLegend";
import { FleetRouteLayer } from "@/components/map/FleetRouteLayer";
import { MapMarker } from "@/components/map/MapMarker";
import { MapShell } from "@/components/map/MapShell";
import { MapView } from "@/components/map/MapView";
import { MapTerminals } from "@/components/map/TerminalLayer";
import { useFleetFormat } from "@/hooks/tms-flow/useFleetFormat";
import { MAP_ICON_PALETTE } from "@/lib/mapbox/mapIcons";
import type { FleetRoute, FleetVehicle } from "@/types/tms-flow/fleet.types";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import { isStatus } from "@/utils/status/statusMatch";
import { locatedStops } from "@/utils/tms-flow/fleet";
import type { MapPadding } from "@/utils/tms-flow/focusCamera";
import { stopKind } from "@/utils/trips/tripProgress";

/** Nhiều xe hơn mức này thì chỉ hiện biển số khi trỏ vào, để các nhãn không đè nhau. */
const MAX_LABELLED = 40;
const OVERLAY_SPACE = 360;

/** Điểm lấy hàng xanh lá, điểm giao đỏ, điểm khác xám. */
const STOP_COLOR = {
  delivery: MAP_ICON_PALETTE.delivery.light,
  other: MAP_ICON_PALETTE.inactive.light,
  pickup: MAP_ICON_PALETTE.pickup.light,
};

interface FleetMapProps {
  /** Thay cho bản đồ khi bản đồ không hiện được. */
  fallback?: ReactNode;
  /** Bản đồ nhỏ của một xe không có chỗ, cũng không cần chú thích màu. */
  hasLegend?: boolean;
  /** Chọn một xe thì các xe khác vẫn còn trên bản đồ. */
  keepsOthers?: boolean;
  onSelect: (truckId: string) => void;
  /** Thẻ của xe đang chọn, nằm bên trái bản đồ. */
  overlay?: ReactNode;
  routes: ReadonlyMap<string, FleetRoute>;
  selected?: FleetVehicle;
  testId?: string;
  vehicles: readonly FleetVehicle[];
  /** Đổi khi người dùng lọc, để bản đồ ôm lại các xe còn hiện. */
  viewKey?: string;
}

const NARROW_PADDING: MapPadding = { bottom: 72, left: 40, right: 56, top: 40 };

export const FleetMap = ({
  fallback,
  hasLegend = true,
  keepsOthers = false,
  onSelect,
  overlay,
  routes,
  selected,
  testId,
  vehicles,
  viewKey = "",
}: FleetMapProps) => {
  const { t } = useTranslation();
  const { stopLabel, stopPlace, stopTime } = useFleetFormat();
  const isWide = Grid.useBreakpoint().md === true;

  /** Xe duy nhất trên bản đồ: vẽ đủ từng điểm dừng và ôm trọn tuyến của xe đó. */
  const only = keepsOthers ? undefined : selected;
  const shown = only ? [only] : vehicles;
  const located = shown.flatMap((vehicle) => (vehicle.position ? [{ ...vehicle, position: vehicle.position }] : []));
  const lines = shown.flatMap(({ truck }) => {
    const route = routes.get(truck.id);
    return route
      ? [{ done: route.done, isFaded: truck.id !== selected?.truck.id, remaining: route.remaining }]
      : [];
  });
  const stops = shown.flatMap(({ etas, stops: tripStops, truck }) => {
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
    ...located.map(({ position }) => position),
    ...stops.map(({ point }) => point),
    ...(only ? lines.flatMap(({ done, remaining }) => [...done, ...remaining]) : []),
  ];

  // Dấu ở phần ba bên phải thì ghi nhãn sang trái để không bị mép bản đồ cắt.
  const longitudes = points.map(([longitude]) => longitude);
  const west = longitudes.reduce((min, value) => Math.min(min, value), Infinity);
  const east = longitudes.reduce((max, value) => Math.max(max, value), -Infinity);
  const markerClass = ([longitude]: MapboxLngLat, extra = "") =>
    ["fleet-marker", extra, longitude > west + ((east - west) * 2) / 3 ? "fleet-marker--flip" : ""].join(" ");

  const padding: MapPadding = isWide
    ? { bottom: 80, left: overlay ? OVERLAY_SPACE : 96, right: 96, top: 60 }
    : NARROW_PADDING;

  return (
    <MapShell fallback={fallback} overlay={overlay} testId={testId}>
      <MapTerminals />
      <FleetRouteLayer lines={lines} />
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
          className={markerClass(position, located.length > MAX_LABELLED ? "fleet-marker--quiet" : "")}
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
        focusKey={[only?.truck.id ?? viewKey, lines.length > 0, points.length > 0, isWide].join("|")}
        padding={padding}
        points={points}
      />
      {hasLegend ? <FleetLegend /> : null}
    </MapShell>
  );
};
