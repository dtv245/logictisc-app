/** Bản đồ nhỏ chỉ để nhìn trên điện thoại tài xế: đường đi, điểm dừng và xe. */
import { FleetDot } from "@/components/map/FleetDot";
import { FleetRouteLayer } from "@/components/map/FleetRouteLayer";
import { MapMarker } from "@/components/map/MapMarker";
import { MapShell } from "@/components/map/MapShell";
import { MapView } from "@/components/map/MapView";
import { MAP_ROUTE_COLOR } from "@/lib/mapbox/mapIcons";
import type { FleetState } from "@/types/tms-flow/fleet.types";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";

const PADDING = { bottom: 24, left: 48, right: 96, top: 32 };

interface DriverMapProps {
  height: number;
  /** Đổi khi cần ôm lại khung nhìn. */
  focusKey: string;
  label: string;
  route?: readonly MapboxLngLat[];
  stops?: readonly { badge: string; label: string; point: MapboxLngLat }[];
  truck?: { label: string; point: MapboxLngLat; state: FleetState };
  /** Các điểm phải nằm trong khung; để trống thì ôm cả đường đi. */
  view?: readonly MapboxLngLat[];
}

export const DriverMap = ({ focusKey, height, label, route = [], stops = [], truck, view }: DriverMapProps) => {
  const points = view ?? [...route, ...stops.map(({ point }) => point), ...(truck ? [truck.point] : [])];
  if (points.length === 0) return null;

  return (
    <div aria-label={label} className="driver-map" role="group" style={{ height }}>
      <MapShell testId="driver-map">
        <FleetRouteLayer lines={[{ done: [], isFaded: false, remaining: [...route] }]} />
        {stops.map(({ badge, label: name, point }) => (
          <MapMarker className="fleet-marker" key={badge} label={name || badge} position={point}>
            <span className="fleet-stop" style={{ borderColor: MAP_ROUTE_COLOR }}>{badge}</span>
            {name ? <span className="fleet-marker__label">{name}</span> : null}
          </MapMarker>
        ))}
        {truck ? (
          <MapMarker className="fleet-marker" label={truck.label} position={truck.point}>
            <FleetDot state={truck.state} />
            <span className="fleet-marker__label">{truck.label}</span>
          </MapMarker>
        ) : null}
        <MapView focusKey={focusKey} hasButtons={false} padding={PADDING} points={points} />
      </MapShell>
    </div>
  );
};
